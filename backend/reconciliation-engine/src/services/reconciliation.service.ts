import { Pool } from 'pg';
import { createClient } from 'redis';
import { AlertGenerator } from './alert-generator';

enum ReconciliationStatus {
  PENDING = 'pending',
  MATCHED = 'matched',
  MISMATCHED = 'mismatched',
  MISSING_BLOCKCHAIN = 'missing_blockchain',
  MISSING_CASINO = 'missing_casino',
  MANUAL_REVIEW = 'manual_review',
}

interface CasinoTransaction {
  id: string;
  player_id: string;
  wallet_address: string;
  amount: number;
  currency: string;
  transaction_type: string;
  created_at: Date;
  tx_hash?: string;
}

interface BlockchainTransaction {
  id: string;
  tx_hash: string;
  wallet_address: string;
  amount: number;
  currency: string;
  is_incoming: boolean;
  block_timestamp: Date;
  transaction_fee: number;
}

interface MatchResult {
  casinoTxId: string;
  blockchainTxId: string | null;
  score: number;
  status: ReconciliationStatus;
  discrepancies: string[];
}

export class ReconciliationService {
  private dbPool: Pool;
  private redisClient: any;
  private alertGenerator: AlertGenerator;
  private config = {
    amountTolerance: parseFloat(process.env.RECONCILIATION_AMOUNT_TOLERANCE || '0.01'), // 1%
    timeWindowMinutes: parseInt(process.env.RECONCILIATION_TIME_WINDOW || '60'), // 60 minutes
    minMatchScore: 60,
  };

  constructor() {
    this.dbPool = new Pool({
      connectionString: process.env.DATABASE_URL,
    });

    this.redisClient = createClient({
      url: process.env.REDIS_URL,
    });

    this.alertGenerator = new AlertGenerator(this.dbPool, this.redisClient);
  }

  async start() {
    console.log('✅ Connecting to database and Redis...');
    await this.redisClient.connect();

    console.log('🔀 Reconciliation Engine Started');
    console.log(`   - Time window: ${this.config.timeWindowMinutes} minutes`);
    console.log(`   - Amount tolerance: ${this.config.amountTolerance * 100}%`);
    console.log(`   - Minimum match score: ${this.config.minMatchScore}`);

    // Run reconciliation periodically
    setInterval(async () => {
      await this.runReconciliation();
    }, 60000); // 1 minute

    // Run alert checks periodically (every 5 minutes)
    setInterval(async () => {
      await this.runAlertChecks();
    }, 300000); // 5 minutes

    // Run first reconciliation and alert check immediately
    await this.runReconciliation();
    await this.runAlertChecks();
  }

  async runAlertChecks() {
    try {
      console.log('🔔 Running alert checks...');
      await this.alertGenerator.checkLargeTransactions();
      await this.alertGenerator.checkSuspiciousActivity();
      console.log('   ✅ Alert checks complete');
    } catch (error: any) {
      console.error('❌ Alert check error:', error.message);
    }
  }

  async stop() {
    await this.redisClient.quit();
    await this.dbPool.end();
  }

  async runReconciliation() {
    try {
      console.log('🔍 Running reconciliation...');
      const startTime = Date.now();

      // Step 1: Get unreconciled casino transactions
      const casinoTransactions = await this.getUnreconciledCasinoTransactions();
      console.log(`   Found ${casinoTransactions.length} unreconciled casino transactions`);

      if (casinoTransactions.length === 0) {
        console.log('   ✅ No transactions to reconcile');
        return;
      }

      // Step 2: Process each casino transaction
      let matchedCount = 0;
      let mismatchedCount = 0;
      let missingCount = 0;

      for (const casinoTx of casinoTransactions) {
        const matchResult = await this.matchTransaction(casinoTx);
        await this.storeReconciliationResult(matchResult);

        // Generate alerts for mismatches and missing transactions
        if (matchResult.status === ReconciliationStatus.MISMATCHED ||
            matchResult.status === ReconciliationStatus.MANUAL_REVIEW) {
          await this.alertGenerator.generateAlertForReconciliationMismatch(
            matchResult.casinoTxId,
            matchResult.discrepancies,
            matchResult.score
          );
        } else if (matchResult.status === ReconciliationStatus.MISSING_BLOCKCHAIN) {
          await this.alertGenerator.generateAlertForMissingBlockchainTx(
            casinoTx.id,
            casinoTx.wallet_address,
            casinoTx.amount,
            casinoTx.currency
          );
        }

        // Emit event if there's a mismatch or missing transaction
        if (matchResult.status === ReconciliationStatus.MISMATCHED ||
            matchResult.status === ReconciliationStatus.MISSING_BLOCKCHAIN) {
          await this.emitReconciliationEvent(matchResult, casinoTx);
        }

        // Count results
        if (matchResult.status === ReconciliationStatus.MATCHED) {
          matchedCount++;
        } else if (matchResult.status === ReconciliationStatus.MISMATCHED) {
          mismatchedCount++;
        } else if (matchResult.status === ReconciliationStatus.MISSING_BLOCKCHAIN) {
          missingCount++;
        }
      }

      const duration = ((Date.now() - startTime) / 1000).toFixed(2);
      console.log(`   ✅ Reconciliation complete in ${duration}s:
        - Matched: ${matchedCount}
        - Mismatched: ${mismatchedCount}
        - Missing blockchain: ${missingCount}`);
    } catch (error: any) {
      console.error('❌ Reconciliation error:', error.message);
    }
  }

  private async getUnreconciledCasinoTransactions(): Promise<CasinoTransaction[]> {
    const result = await this.dbPool.query(`
      SELECT ct.*
      FROM casino_transactions ct
      LEFT JOIN reconciliation_results rr ON ct.id = rr.casino_transaction_id
      WHERE rr.id IS NULL
      AND ct.created_at > NOW() - INTERVAL '7 days'
      ORDER BY ct.created_at DESC
      LIMIT 100
    `);

    return result.rows;
  }

  private async matchTransaction(casinoTx: CasinoTransaction): Promise<MatchResult> {
    const discrepancies: string[] = [];
    let score = 0;
    let blockchainTx: BlockchainTransaction | null = null;

    // Calculate time window
    const timeWindow = this.config.timeWindowMinutes * 60 * 1000; // Convert to milliseconds
    const earliestTime = new Date(casinoTx.created_at.getTime() - timeWindow);
    const latestTime = new Date(casinoTx.created_at.getTime() + timeWindow);

    // Find potential blockchain matches
    const candidates = await this.findBlockchainCandidates(
      casinoTx.wallet_address,
      casinoTx.currency,
      earliestTime,
      latestTime,
      casinoTx.transaction_type
    );

    if (candidates.length === 0) {
      // No blockchain transaction found
      return {
        casinoTxId: casinoTx.id,
        blockchainTxId: null,
        score: 0,
        status: ReconciliationStatus.MISSING_BLOCKCHAIN,
        discrepancies: ['No matching blockchain transaction found'],
      };
    }

    // Score each candidate and pick the best match
    let bestScore = 0;
    for (const candidate of candidates) {
      const candidateScore = this.calculateMatchScore(casinoTx, candidate, discrepancies);
      if (candidateScore > bestScore) {
        bestScore = candidateScore;
        blockchainTx = candidate;
        score = candidateScore;
      }
    }

    // Determine status based on score and discrepancies
    let status: ReconciliationStatus;
    if (score >= 90) {
      status = ReconciliationStatus.MATCHED;
    } else if (score >= this.config.minMatchScore) {
      status = ReconciliationStatus.MANUAL_REVIEW;
    } else {
      status = ReconciliationStatus.MISMATCHED;
    }

    return {
      casinoTxId: casinoTx.id,
      blockchainTxId: blockchainTx?.id || null,
      score,
      status,
      discrepancies,
    };
  }

  private async findBlockchainCandidates(
    walletAddress: string,
    currency: string,
    earliestTime: Date,
    latestTime: Date,
    transactionType: string
  ): Promise<BlockchainTransaction[]> {
    // Determine if we're looking for incoming or outgoing transactions
    const isIncoming = transactionType === 'deposit';

    const result = await this.dbPool.query(
      `SELECT * FROM blockchain_transactions
       WHERE wallet_address = $1
       AND currency = $2
       AND is_incoming = $3
       AND block_timestamp BETWEEN $4 AND $5
       ORDER BY block_timestamp DESC
       LIMIT 10`,
      [walletAddress, currency, isIncoming, earliestTime, latestTime]
    );

    return result.rows;
  }

  private calculateMatchScore(
    casinoTx: CasinoTransaction,
    blockchainTx: BlockchainTransaction,
    discrepancies: string[]
  ): number {
    let score = 0;

    // 1. Amount matching (50 points)
    const amountDiff = Math.abs(casinoTx.amount - blockchainTx.amount);
    const amountDiffPercent = amountDiff / casinoTx.amount;

    if (amountDiff === 0) {
      score += 50;
    } else if (amountDiffPercent <= this.config.amountTolerance) {
      score += 30;
      discrepancies.push(`Amount difference: ${(amountDiffPercent * 100).toFixed(2)}%`);
    } else {
      discrepancies.push(`Amount mismatch: Casino ${casinoTx.amount} vs Blockchain ${blockchainTx.amount}`);
    }

    // 2. Timestamp proximity (30 points)
    const timeDiff = Math.abs(casinoTx.created_at.getTime() - blockchainTx.block_timestamp.getTime());
    const timeDiffMinutes = timeDiff / (60 * 1000);

    if (timeDiffMinutes <= 5) {
      score += 30;
    } else if (timeDiffMinutes <= 15) {
      score += 20;
    } else if (timeDiffMinutes <= this.config.timeWindowMinutes) {
      score += 10;
      discrepancies.push(`Time difference: ${timeDiffMinutes.toFixed(1)} minutes`);
    } else {
      discrepancies.push(`Time difference too large: ${timeDiffMinutes.toFixed(1)} minutes`);
    }

    // 3. Transaction hash matching (20 points) - if available
    if (casinoTx.tx_hash && casinoTx.tx_hash === blockchainTx.tx_hash) {
      score += 20; // Perfect match on tx_hash
    } else if (casinoTx.tx_hash) {
      discrepancies.push('Transaction hash mismatch');
    } else {
      score += 10; // Partial points if tx_hash not provided
    }

    return score;
  }

  private async storeReconciliationResult(result: MatchResult) {
    try {
      await this.dbPool.query(
        `INSERT INTO reconciliation_results (
          casino_transaction_id, blockchain_transaction_id, status, match_score, discrepancies
        ) VALUES ($1, $2, $3, $4, $5)
        ON CONFLICT (casino_transaction_id)
        DO UPDATE SET
          blockchain_transaction_id = $2,
          status = $3,
          match_score = $4,
          discrepancies = $5,
          reconciled_at = NOW()`,
        [
          result.casinoTxId,
          result.blockchainTxId,
          result.status,
          result.score,
          JSON.stringify(result.discrepancies),
        ]
      );
    } catch (error: any) {
      console.error(`Error storing reconciliation result: ${error.message}`);
    }
  }

  private async emitReconciliationEvent(result: MatchResult, casinoTx: CasinoTransaction) {
    try {
      const event = {
        type: 'reconciliation:completed',
        data: {
          casinoTransactionId: result.casinoTxId,
          status: result.status,
          score: result.score,
          discrepancies: result.discrepancies,
          walletAddress: casinoTx.wallet_address,
          amount: casinoTx.amount,
          currency: casinoTx.currency,
        },
        timestamp: new Date().toISOString(),
      };

      await this.redisClient.publish('reconciliation:completed', JSON.stringify(event));
    } catch (error: any) {
      console.error(`Error emitting reconciliation event: ${error.message}`);
    }
  }
}
