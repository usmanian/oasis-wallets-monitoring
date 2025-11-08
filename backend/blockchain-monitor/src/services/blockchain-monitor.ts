import { Pool } from 'pg';
import { createClient } from 'redis';
import { BlockchainClientFactory, BlockchainTransaction } from '../clients/blockchain-api-client';

export class BlockchainMonitor {
  private dbPool: Pool;
  private redisClient: any;
  private intervalId: NodeJS.Timeout | null = null;
  private lastCheckedBlocks: Map<string, number> = new Map();

  constructor() {
    this.dbPool = new Pool({
      connectionString: process.env.DATABASE_URL,
    });

    this.redisClient = createClient({
      url: process.env.REDIS_URL,
    });
  }

  async start() {
    console.log('✅ Connecting to database and Redis...');
    await this.redisClient.connect();

    console.log('🚀 Blockchain monitoring started');
    console.log('   - Polling interval: 30 seconds');
    console.log('   - Supported chains: Ethereum, BSC, Bitcoin, Polygon, etc.');

    // Start monitoring loop
    this.intervalId = setInterval(async () => {
      await this.monitorWallets();
    }, parseInt(process.env.BLOCKCHAIN_POLL_INTERVAL || '30000'));

    // Run first check immediately
    await this.monitorWallets();
  }

  async stop() {
    if (this.intervalId) {
      clearInterval(this.intervalId);
    }
    await this.redisClient.quit();
    await this.dbPool.end();
  }

  private async monitorWallets() {
    try {
      console.log('🔍 Checking for wallet updates...');

      // Get active wallets from database
      const result = await this.dbPool.query(
        'SELECT * FROM player_wallets WHERE is_active = true'
      );

      console.log(`📊 Monitoring ${result.rows.length} wallets`);

      for (const wallet of result.rows) {
        await this.checkWalletTransactions(wallet);
      }
    } catch (error) {
      console.error('❌ Error monitoring wallets:', error);
    }
  }

  private async checkWalletTransactions(wallet: any) {
    try {
      const client = BlockchainClientFactory.createClient(wallet.blockchain);

      if (!client) {
        // API key not configured, skip silently
        return;
      }

      console.log(`  Checking ${wallet.blockchain}: ${wallet.wallet_address.substring(0, 12)}...`);

      // Get last checked block for this wallet to avoid re-processing old transactions
      const walletKey = `${wallet.blockchain}:${wallet.wallet_address}`;
      const startBlock = this.lastCheckedBlocks.get(walletKey) || 0;

      // Fetch transactions from blockchain API
      const transactions = await client.getTransactions(wallet.wallet_address, startBlock);

      if (transactions.length > 0) {
        console.log(`    Found ${transactions.length} transaction(s)`);

        // Store each transaction in the database
        let newTransactionCount = 0;
        for (const tx of transactions) {
          const stored = await this.storeTransaction(tx);
          if (stored) {
            newTransactionCount++;
            // Emit Redis event for new transaction
            await this.emitTransactionEvent(tx);
          }
        }

        if (newTransactionCount > 0) {
          console.log(`    ✅ Stored ${newTransactionCount} new transaction(s)`);
        }

        // Update last checked block
        if (transactions.length > 0) {
          const maxBlock = Math.max(...transactions.map(t => t.blockNumber));
          this.lastCheckedBlocks.set(walletKey, maxBlock);
        }
      }
    } catch (error: any) {
      console.error(`Error checking wallet ${wallet.wallet_address}: ${error.message}`);
    }
  }

  private async storeTransaction(tx: BlockchainTransaction): Promise<boolean> {
    try {
      // Check if transaction already exists
      const existingTx = await this.dbPool.query(
        'SELECT id FROM blockchain_transactions WHERE tx_hash = $1',
        [tx.txHash]
      );

      if (existingTx.rows.length > 0) {
        // Transaction already exists, skip
        return false;
      }

      // Insert new transaction
      await this.dbPool.query(
        `INSERT INTO blockchain_transactions (
          tx_hash, wallet_address, blockchain, from_address, to_address,
          amount, currency, block_number, block_timestamp, confirmations,
          gas_used, gas_price, transaction_fee, is_incoming, status, metadata
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16)`,
        [
          tx.txHash,
          tx.walletAddress,
          tx.blockchain,
          tx.fromAddress,
          tx.toAddress,
          tx.amount,
          tx.currency,
          tx.blockNumber,
          tx.blockTimestamp,
          tx.confirmations,
          tx.gasUsed || null,
          tx.gasPrice || null,
          tx.transactionFee || null,
          tx.isIncoming,
          tx.confirmations >= 12 ? 'confirmed' : 'pending',
          JSON.stringify({
            gas_fee: tx.transactionFee,
            confirmations: tx.confirmations
          })
        ]
      );

      return true;
    } catch (error: any) {
      console.error(`Error storing transaction ${tx.txHash}: ${error.message}`);
      return false;
    }
  }

  private async emitTransactionEvent(tx: BlockchainTransaction) {
    try {
      const event = {
        type: 'blockchain:new-transaction',
        data: {
          txHash: tx.txHash,
          blockchain: tx.blockchain,
          walletAddress: tx.walletAddress,
          amount: tx.amount,
          currency: tx.currency,
          isIncoming: tx.isIncoming,
          timestamp: tx.blockTimestamp,
        },
        timestamp: new Date().toISOString(),
      };

      await this.redisClient.publish('blockchain:new-transaction', JSON.stringify(event));
    } catch (error: any) {
      console.error(`Error emitting transaction event: ${error.message}`);
    }
  }
}
