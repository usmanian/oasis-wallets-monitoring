/**
 * Metabase Sync Service
 * Orchestrates the synchronization process from Metabase to database
 */

import { Pool } from 'pg';
import { MetabaseConfigManager } from './config';
import { MetabaseAPIClient } from './client';
import { MetabaseDataTransformer } from './transformer';
import {
  CasinoTransaction,
  MetabaseSyncStatus,
  MetabaseSyncError,
  SyncOptions,
  SyncResult,
} from './types';

export class MetabaseSyncService {
  private config: MetabaseConfigManager;
  private client: MetabaseAPIClient;
  private transformer: MetabaseDataTransformer;
  private db: Pool;
  private isRunning: boolean = false;

  constructor(config: MetabaseConfigManager, dbPool: Pool) {
    this.config = config;
    this.client = new MetabaseAPIClient(config);
    this.transformer = new MetabaseDataTransformer(config);
    this.db = dbPool;
  }

  /**
   * Execute a full sync from Metabase
   */
  async sync(options: SyncOptions = {}): Promise<SyncResult> {
    if (this.isRunning) {
      throw new Error('Sync is already running');
    }

    this.isRunning = true;
    const startTime = Date.now();

    let syncStatusId: number | undefined;

    try {
      console.log('[Sync] Starting Metabase sync...');

      // Create sync status record
      syncStatusId = await this.createSyncStatus();

      // Determine last sync timestamp for incremental sync
      const lastSyncTimestamp = options.incrementalSync
        ? await this.getLastSyncTimestamp()
        : undefined;

      let allValid: CasinoTransaction[] = [];
      let allInvalid: Array<{ transaction: CasinoTransaction; errors: string[] }> = [];
      let totalRowCount = 0;

      // Check mode: SQL or Card
      if (this.config.mode === 'sql') {
        console.log('[Sync] SQL mode detected - executing direct SQL queries');

        // Fetch deposits via SQL
        console.log('[Sync SQL] Fetching deposits from bi_payment.deposit...');
        const depositResponse = await this.client.executeSQLIncremental('deposit', lastSyncTimestamp);
        totalRowCount += depositResponse.data.rows.length;

        console.log('[Sync SQL] Transforming deposit transactions...');
        const { valid: validDeposits, invalid: invalidDeposits } =
          this.transformer.transformAndValidate(depositResponse, 'deposit');

        allValid = allValid.concat(validDeposits);
        allInvalid = allInvalid.concat(invalidDeposits);
        console.log(`[Sync SQL] Deposits: ${validDeposits.length} valid, ${invalidDeposits.length} invalid`);

        // Fetch withdrawals via SQL
        console.log('[Sync SQL] Fetching withdrawals from bi_payment.withdrawal...');
        const withdrawalResponse = await this.client.executeSQLIncremental('withdrawal', lastSyncTimestamp);
        totalRowCount += withdrawalResponse.data.rows.length;

        console.log('[Sync SQL] Transforming withdrawal transactions...');
        const { valid: validWithdrawals, invalid: invalidWithdrawals } =
          this.transformer.transformAndValidate(withdrawalResponse, 'withdrawal');

        allValid = allValid.concat(validWithdrawals);
        allInvalid = allInvalid.concat(invalidWithdrawals);
        console.log(`[Sync SQL] Withdrawals: ${validWithdrawals.length} valid, ${invalidWithdrawals.length} invalid`);

      } else if (this.config.isDualCardMode()) {
        // Card mode with dual cards
        console.log('[Sync] Dual-card mode detected - fetching from deposit and withdrawal cards separately');

        // Fetch from deposit card
        if (this.config.depositCardId) {
          console.log(`[Sync] Fetching deposits from card ${this.config.depositCardId}...`);
          const depositResponse = await this.client.executeCardIncremental(
            this.config.depositCardId,
            lastSyncTimestamp
          );
          totalRowCount += depositResponse.row_count;

          console.log('[Sync] Transforming deposit transactions...');
          const { valid: validDeposits, invalid: invalidDeposits } =
            this.transformer.transformAndValidate(depositResponse, 'deposit');

          allValid = allValid.concat(validDeposits);
          allInvalid = allInvalid.concat(invalidDeposits);
          console.log(`[Sync] Deposits: ${validDeposits.length} valid, ${invalidDeposits.length} invalid`);
        }

        // Fetch from withdrawal card
        if (this.config.withdrawalCardId) {
          console.log(`[Sync] Fetching withdrawals from card ${this.config.withdrawalCardId}...`);
          const withdrawalResponse = await this.client.executeCardIncremental(
            this.config.withdrawalCardId,
            lastSyncTimestamp
          );
          totalRowCount += withdrawalResponse.row_count;

          console.log('[Sync] Transforming withdrawal transactions...');
          const { valid: validWithdrawals, invalid: invalidWithdrawals } =
            this.transformer.transformAndValidate(withdrawalResponse, 'withdrawal');

          allValid = allValid.concat(validWithdrawals);
          allInvalid = allInvalid.concat(invalidWithdrawals);
          console.log(`[Sync] Withdrawals: ${validWithdrawals.length} valid, ${invalidWithdrawals.length} invalid`);
        }
      } else {
        // Legacy single-card mode
        console.log('[Sync] Single-card mode - fetching from legacy card');
        const cardId = this.config.cardId;

        if (!cardId) {
          throw new Error('No card ID configured');
        }

        console.log('[Sync] Fetching data from Metabase...');
        const response = await this.client.executeCardIncremental(cardId, lastSyncTimestamp);
        totalRowCount = response.row_count;

        console.log('[Sync] Transforming data...');
        const { valid, invalid } = this.transformer.transformAndValidate(response);
        allValid = valid;
        allInvalid = invalid;
      }

      // Store invalid records as errors
      if (allInvalid.length > 0) {
        await this.storeErrors(syncStatusId, allInvalid);
      }

      // Store valid transactions in database
      let recordsInserted = 0;
      let recordsUpdated = 0;
      let recordsFailed = 0;

      if (!options.dryRun && allValid.length > 0) {
        console.log('[Sync] Storing transactions in database...');
        const result = await this.storeTransactions(allValid);
        recordsInserted = result.inserted;
        recordsUpdated = result.updated;
        recordsFailed = result.failed;
      }

      // Update sync status
      const syncDuration = Date.now() - startTime;
      await this.completeSyncStatus(syncStatusId, {
        recordsFetched: totalRowCount,
        recordsInserted,
        recordsUpdated,
        recordsFailed: recordsFailed + allInvalid.length,
      });

      console.log(`[Sync] ✅ Sync completed in ${syncDuration}ms`);
      console.log(`[Sync] Fetched: ${totalRowCount}, Inserted: ${recordsInserted}, Updated: ${recordsUpdated}, Failed: ${recordsFailed + allInvalid.length}`);

      return {
        success: true,
        recordsFetched: totalRowCount,
        recordsInserted,
        recordsUpdated,
        recordsFailed: recordsFailed + allInvalid.length,
        errors: [],
        syncDuration,
        lastSyncedTimestamp: this.getLatestTimestamp(allValid),
      };
    } catch (error) {
      const syncDuration = Date.now() - startTime;
      const errorMessage = error instanceof Error ? error.message : String(error);

      console.error('[Sync] ❌ Sync failed:', errorMessage);

      if (syncStatusId) {
        await this.failSyncStatus(syncStatusId, errorMessage);
      }

      return {
        success: false,
        recordsFetched: 0,
        recordsInserted: 0,
        recordsUpdated: 0,
        recordsFailed: 0,
        errors: [{ error_type: 'sync_error', error_message: errorMessage } as any],
        syncDuration,
      };
    } finally {
      this.isRunning = false;
    }
  }

  /**
   * Create sync status record
   */
  private async createSyncStatus(): Promise<number> {
    const query = `
      INSERT INTO metabase_sync_status (sync_started_at, status, records_fetched, records_inserted, records_updated, records_failed)
      VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING id
    `;

    const result = await this.db.query(query, [new Date(), 'running', 0, 0, 0, 0]);
    return result.rows[0].id;
  }

  /**
   * Complete sync status
   */
  private async completeSyncStatus(
    id: number,
    stats: {
      recordsFetched: number;
      recordsInserted: number;
      recordsUpdated: number;
      recordsFailed: number;
    }
  ): Promise<void> {
    const query = `
      UPDATE metabase_sync_status
      SET sync_completed_at = $1,
          status = $2,
          records_fetched = $3,
          records_inserted = $4,
          records_updated = $5,
          records_failed = $6
      WHERE id = $7
    `;

    await this.db.query(query, [
      new Date(),
      'completed',
      stats.recordsFetched,
      stats.recordsInserted,
      stats.recordsUpdated,
      stats.recordsFailed,
      id,
    ]);
  }

  /**
   * Mark sync status as failed
   */
  private async failSyncStatus(id: number, errorMessage: string): Promise<void> {
    const query = `
      UPDATE metabase_sync_status
      SET sync_completed_at = $1,
          status = $2,
          error_message = $3
      WHERE id = $4
    `;

    await this.db.query(query, [new Date(), 'failed', errorMessage, id]);
  }

  /**
   * Store transactions in database
   */
  private async storeTransactions(transactions: CasinoTransaction[]): Promise<{
    inserted: number;
    updated: number;
    failed: number;
  }> {
    let inserted = 0;
    let updated = 0;
    let failed = 0;

    for (const transaction of transactions) {
      try {
        // Note: blockchain is set to NULL and will be auto-detected by the API service
        // based on wallet_address + currency. See NetworkDetectionService for details.
        const metadataWithDetectionFlag = transaction.metadata
          ? { ...transaction.metadata, blockchain_auto_detection_needed: true }
          : { blockchain_auto_detection_needed: true };

        const query = `
          INSERT INTO casino_transactions (
            transaction_id, wallet_address, amount, currency, blockchain,
            transaction_type, status, timestamp, platform_reference, user_id,
            session_id, ip_address, metadata, source, synced_at
          )
          VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15)
          ON CONFLICT (transaction_id)
          DO UPDATE SET
            wallet_address = EXCLUDED.wallet_address,
            amount = EXCLUDED.amount,
            currency = EXCLUDED.currency,
            blockchain = EXCLUDED.blockchain,
            transaction_type = EXCLUDED.transaction_type,
            status = EXCLUDED.status,
            timestamp = EXCLUDED.timestamp,
            platform_reference = EXCLUDED.platform_reference,
            user_id = EXCLUDED.user_id,
            session_id = EXCLUDED.session_id,
            ip_address = EXCLUDED.ip_address,
            metadata = EXCLUDED.metadata,
            synced_at = EXCLUDED.synced_at
          RETURNING (xmax = 0) AS inserted
        `;

        const result = await this.db.query(query, [
          transaction.transaction_id,
          transaction.wallet_address,
          transaction.amount,
          transaction.currency,
          null, // blockchain - set to NULL, will be auto-detected later
          transaction.transaction_type,
          transaction.status,
          transaction.timestamp,
          transaction.platform_reference,
          transaction.user_id,
          transaction.session_id,
          transaction.ip_address,
          JSON.stringify(metadataWithDetectionFlag),
          transaction.source,
          transaction.synced_at,
        ]);

        if (result.rows[0].inserted) {
          inserted++;
        } else {
          updated++;
        }
      } catch (error) {
        console.error('[Sync] Failed to store transaction:', transaction.transaction_id, error);
        failed++;
      }
    }

    return { inserted, updated, failed };
  }

  /**
   * Store sync errors
   */
  private async storeErrors(
    syncStatusId: number,
    invalid: Array<{ transaction: CasinoTransaction; errors: string[] }>
  ): Promise<void> {
    for (const item of invalid) {
      try {
        const query = `
          INSERT INTO metabase_sync_errors (
            sync_status_id, transaction_id, error_type, error_message, error_details, occurred_at
          )
          VALUES ($1, $2, $3, $4, $5, $6)
        `;

        await this.db.query(query, [
          syncStatusId,
          item.transaction.transaction_id || null,
          'validation_error',
          item.errors.join(', '),
          JSON.stringify({ transaction: item.transaction, errors: item.errors }),
          new Date(),
        ]);
      } catch (error) {
        console.error('[Sync] Failed to store error record:', error);
      }
    }
  }

  /**
   * Get last sync timestamp for incremental sync
   */
  private async getLastSyncTimestamp(): Promise<Date | undefined> {
    const query = `
      SELECT last_synced_timestamp
      FROM metabase_sync_status
      WHERE status = 'completed'
      ORDER BY sync_completed_at DESC
      LIMIT 1
    `;

    const result = await this.db.query(query);

    if (result.rows.length > 0 && result.rows[0].last_synced_timestamp) {
      return new Date(result.rows[0].last_synced_timestamp);
    }

    return undefined;
  }

  /**
   * Get latest timestamp from transactions
   */
  private getLatestTimestamp(transactions: CasinoTransaction[]): Date | undefined {
    if (transactions.length === 0) {
      return undefined;
    }

    return transactions.reduce((latest, transaction) => {
      return transaction.timestamp > latest ? transaction.timestamp : latest;
    }, transactions[0].timestamp);
  }

  /**
   * Test connection to Metabase
   */
  async testConnection(): Promise<boolean> {
    return await this.client.testConnection();
  }

  /**
   * Get sync statistics
   */
  async getSyncStats(): Promise<any> {
    const query = `
      SELECT
        COUNT(*) as total_syncs,
        SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) as successful_syncs,
        SUM(CASE WHEN status = 'failed' THEN 1 ELSE 0 END) as failed_syncs,
        SUM(records_fetched) as total_records_fetched,
        SUM(records_inserted) as total_records_inserted,
        SUM(records_updated) as total_records_updated,
        SUM(records_failed) as total_records_failed,
        MAX(sync_completed_at) as last_sync_time
      FROM metabase_sync_status
    `;

    const result = await this.db.query(query);
    return result.rows[0];
  }
}
