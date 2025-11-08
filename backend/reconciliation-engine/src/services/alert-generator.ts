import { Pool } from 'pg';
import { createClient } from 'redis';

enum AlertType {
  LARGE_TRANSACTION = 'large_transaction',
  RECONCILIATION_MISMATCH = 'reconciliation_mismatch',
  MISSING_BLOCKCHAIN_TX = 'missing_blockchain_tx',
  DUPLICATE_TRANSACTION = 'duplicate_transaction',
  SUSPICIOUS_ACTIVITY = 'suspicious_activity',
}

enum AlertSeverity {
  LOW = 'low',
  MEDIUM = 'medium',
  HIGH = 'high',
  CRITICAL = 'critical',
}

interface AlertData {
  type: AlertType;
  severity: AlertSeverity;
  title: string;
  message: string;
  metadata: any;
}

export class AlertGenerator {
  private dbPool: Pool;
  private redisClient: any;
  private config = {
    largeTransactionThreshold: parseFloat(process.env.LARGE_TRANSACTION_THRESHOLD_USD || '10000'),
    suspiciousVelocityWindow: 10, // minutes
    suspiciousVelocityCount: 5, // number of transactions
  };

  constructor(dbPool: Pool, redisClient: any) {
    this.dbPool = dbPool;
    this.redisClient = redisClient;
  }

  async generateAlertForReconciliationMismatch(
    casinoTxId: string,
    discrepancies: string[],
    matchScore: number
  ) {
    const alert: AlertData = {
      type: AlertType.RECONCILIATION_MISMATCH,
      severity: matchScore < 40 ? AlertSeverity.HIGH : AlertSeverity.MEDIUM,
      title: 'Reconciliation Mismatch Detected',
      message: `Transaction ${casinoTxId} has reconciliation issues. Match score: ${matchScore}`,
      metadata: {
        casino_transaction_id: casinoTxId,
        discrepancies,
        match_score: matchScore,
      },
    };

    await this.storeAlert(alert);
  }

  async generateAlertForMissingBlockchainTx(casinoTxId: string, walletAddress: string, amount: number, currency: string) {
    const alert: AlertData = {
      type: AlertType.MISSING_BLOCKCHAIN_TX,
      severity: amount > 1000 ? AlertSeverity.HIGH : AlertSeverity.MEDIUM,
      title: 'Missing Blockchain Transaction',
      message: `Casino transaction ${casinoTxId} has no matching blockchain transaction`,
      metadata: {
        casino_transaction_id: casinoTxId,
        wallet_address: walletAddress,
        amount,
        currency,
      },
    };

    await this.storeAlert(alert);
  }

  async checkLargeTransactions() {
    try {
      // Find large unalerted transactions
      const result = await this.dbPool.query(
        `SELECT ct.*
         FROM casino_transactions ct
         LEFT JOIN alerts a ON a.metadata->>'casino_transaction_id' = ct.id AND a.alert_type = $1
         WHERE a.id IS NULL
         AND ct.created_at > NOW() - INTERVAL '1 hour'`,
        [AlertType.LARGE_TRANSACTION]
      );

      for (const tx of result.rows) {
        // Calculate USD value (simplified - in production would use real rates)
        const usdValue = this.estimateUSDValue(tx.amount, tx.currency);

        if (usdValue >= this.config.largeTransactionThreshold) {
          const alert: AlertData = {
            type: AlertType.LARGE_TRANSACTION,
            severity: usdValue >= 50000 ? AlertSeverity.CRITICAL : AlertSeverity.HIGH,
            title: 'Large Transaction Detected',
            message: `Large ${tx.transaction_type} of ${tx.amount} ${tx.currency} (~$${usdValue.toLocaleString()})`,
            metadata: {
              casino_transaction_id: tx.id,
              player_id: tx.player_id,
              amount: tx.amount,
              currency: tx.currency,
              estimated_usd: usdValue,
              transaction_type: tx.transaction_type,
              wallet_address: tx.wallet_address,
            },
          };

          await this.storeAlert(alert);
        }
      }
    } catch (error: any) {
      console.error('Error checking large transactions:', error.message);
    }
  }

  async checkSuspiciousActivity() {
    try {
      // Find wallets with high transaction velocity
      const result = await this.dbPool.query(
        `SELECT wallet_address, COUNT(*) as tx_count, SUM(amount) as total_amount, currency
         FROM casino_transactions
         WHERE created_at > NOW() - INTERVAL '${this.config.suspiciousVelocityWindow} minutes'
         GROUP BY wallet_address, currency
         HAVING COUNT(*) >= $1`,
        [this.config.suspiciousVelocityCount]
      );

      for (const row of result.rows) {
        // Check if alert already exists for this wallet in the last hour
        const existingAlert = await this.dbPool.query(
          `SELECT id FROM alerts
           WHERE alert_type = $1
           AND metadata->>'wallet_address' = $2
           AND created_at > NOW() - INTERVAL '1 hour'`,
          [AlertType.SUSPICIOUS_ACTIVITY, row.wallet_address]
        );

        if (existingAlert.rows.length === 0) {
          const alert: AlertData = {
            type: AlertType.SUSPICIOUS_ACTIVITY,
            severity: AlertSeverity.HIGH,
            title: 'Suspicious Transaction Velocity',
            message: `Wallet ${row.wallet_address} has ${row.tx_count} transactions in ${this.config.suspiciousVelocityWindow} minutes`,
            metadata: {
              wallet_address: row.wallet_address,
              transaction_count: row.tx_count,
              total_amount: row.total_amount,
              currency: row.currency,
              time_window: this.config.suspiciousVelocityWindow,
            },
          };

          await this.storeAlert(alert);
        }
      }
    } catch (error: any) {
      console.error('Error checking suspicious activity:', error.message);
    }
  }

  private async storeAlert(alert: AlertData) {
    try {
      const result = await this.dbPool.query(
        `INSERT INTO alerts (alert_type, severity, title, message, metadata, is_resolved)
         VALUES ($1, $2, $3, $4, $5, false)
         RETURNING id`,
        [alert.type, alert.severity, alert.title, alert.message, JSON.stringify(alert.metadata)]
      );

      const alertId = result.rows[0].id;

      // Emit Redis event for high/critical severity alerts
      if (alert.severity === AlertSeverity.HIGH || alert.severity === AlertSeverity.CRITICAL) {
        await this.emitAlertEvent(alertId, alert);
      }

      console.log(`   ⚠️  Alert created: ${alert.title} (${alert.severity})`);
    } catch (error: any) {
      console.error(`Error storing alert: ${error.message}`);
    }
  }

  private async emitAlertEvent(alertId: string, alert: AlertData) {
    try {
      const event = {
        type: 'alerts:generated',
        data: {
          id: alertId,
          type: alert.type,
          severity: alert.severity,
          title: alert.title,
          message: alert.message,
          metadata: alert.metadata,
        },
        timestamp: new Date().toISOString(),
      };

      await this.redisClient.publish('alerts:generated', JSON.stringify(event));
    } catch (error: any) {
      console.error(`Error emitting alert event: ${error.message}`);
    }
  }

  private estimateUSDValue(amount: number, currency: string): number {
    // Mock conversion rates - in production this would come from a real price API
    const rates: any = {
      BTC: 45000,
      ETH: 2500,
      BNB: 320,
      USDT: 1,
      USDC: 1,
      MATIC: 0.85,
      TRX: 0.12,
      AVAX: 35,
      DAI: 1,
      BUSD: 1,
    };

    return amount * (rates[currency] || 0);
  }
}
