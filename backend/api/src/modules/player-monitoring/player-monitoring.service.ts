import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Between, MoreThanOrEqual, LessThanOrEqual } from 'typeorm';
import { CasinoTransaction } from '../../database/entities';

interface PlayerMonitoringFilters {
  startDate?: string;
  endDate?: string;
  coinType?: string;
  platform?: string;
  status?: string;
  playerId?: string;
}

@Injectable()
export class PlayerMonitoringService {
  constructor(
    @InjectRepository(CasinoTransaction)
    private casinoTransactionRepository: Repository<CasinoTransaction>,
  ) {}

  async getPlayerMonitoringTransactions(filters: PlayerMonitoringFilters) {
    const query = this.casinoTransactionRepository.createQueryBuilder('tx')
      .leftJoinAndSelect('tx.player', 'player')
      .orderBy('tx.timestamp', 'DESC');

    // Apply date range filters
    if (filters.startDate && filters.endDate) {
      query.andWhere('tx.timestamp BETWEEN :startDate AND :endDate', {
        startDate: `${filters.startDate} 00:00:00`,
        endDate: `${filters.endDate} 23:59:59`,
      });
    } else if (filters.startDate) {
      query.andWhere('tx.timestamp >= :startDate', {
        startDate: `${filters.startDate} 00:00:00`,
      });
    } else if (filters.endDate) {
      query.andWhere('tx.timestamp <= :endDate', {
        endDate: `${filters.endDate} 23:59:59`,
      });
    }

    // Apply coin type filter
    if (filters.coinType) {
      query.andWhere('tx.currency = :coinType', { coinType: filters.coinType });
    }

    // Apply platform filter (assuming metadata contains platform info)
    if (filters.platform) {
      query.andWhere("tx.metadata->>'platform' = :platform", { platform: filters.platform });
    }

    // Apply status filter
    if (filters.status) {
      query.andWhere('tx.status = :status', { status: filters.status });
    }

    // Apply player ID filter
    if (filters.playerId) {
      query.andWhere('tx.player_id = :playerId', { playerId: filters.playerId });
    }

    const transactions = await query.getMany();

    // Transform transactions to include all required fields
    const transformedTransactions = transactions.map(tx => {
      const metadata = tx.metadata ? (typeof tx.metadata === 'string' ? JSON.parse(tx.metadata) : tx.metadata) : {};

      // Calculate USD value (simplified - you may want to use real exchange rates)
      const exchangeRates: Record<string, number> = {
        'BTC': 45000, 'ETH': 2500, 'BNB': 320,
        'USDT': 1, 'USDC': 1, 'MATIC': 0.85,
        'TRX': 0.12, 'AVAX': 35, 'DAI': 1, 'BUSD': 1
      };
      const usdValue = (tx.amount || 0) * (exchangeRates[tx.currency] || 1);

      return {
        id: tx.id,
        player_id: tx.player_id,
        username: tx.player?.username || 'Unknown',
        transaction_type: tx.transaction_type,
        amount: tx.amount,
        currency: tx.currency,
        usd_value: usdValue,
        wallet_address: tx.wallet_address,
        status: tx.status,
        timestamp: tx.timestamp,
        balance_before: metadata.balance_before,
        balance_after: metadata.balance_after,
        gas_fee: metadata.gas_fee,
        gas_fee_usd: metadata.gas_fee ? metadata.gas_fee * (exchangeRates[tx.currency] || 1) : undefined,
        gas_fee_paid_by: metadata.fee_paid_by || metadata.gas_fee_paid_by,
        payment_method: metadata.payment_method,
        reference_id: metadata.reference_id || tx.id,
        platform: metadata.platform,
        game: metadata.game,
      };
    });

    return {
      transactions: transformedTransactions,
      total: transformedTransactions.length,
    };
  }

  async getPlayerMonitoringStats(filters: { startDate?: string; endDate?: string }) {
    const transactions = await this.getPlayerMonitoringTransactions(filters);

    const deposits = transactions.transactions.filter(tx => tx.transaction_type === 'deposit');
    const withdrawals = transactions.transactions.filter(tx => tx.transaction_type === 'withdrawal');

    const totalDeposits = deposits.reduce((sum, tx) => sum + (tx.usd_value || 0), 0);
    const totalWithdrawals = withdrawals.reduce((sum, tx) => sum + (tx.usd_value || 0), 0);

    return {
      totalDeposits,
      totalWithdrawals,
      netFlow: totalDeposits - totalWithdrawals,
      depositCount: deposits.length,
      withdrawalCount: withdrawals.length,
      totalTransactions: transactions.total,
    };
  }
}
