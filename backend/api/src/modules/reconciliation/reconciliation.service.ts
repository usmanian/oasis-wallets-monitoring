import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ReconciliationResult, CasinoTransaction, BlockchainTransaction } from '../../database/entities';

enum ReconciliationStatus {
  PENDING = 'pending',
  MATCHED = 'matched',
  MISMATCHED = 'mismatched',
  MISSING_BLOCKCHAIN = 'missing_blockchain',
  MISSING_CASINO = 'missing_casino',
  MANUAL_REVIEW = 'manual_review',
}

@Injectable()
export class ReconciliationService {
  constructor(
    @InjectRepository(ReconciliationResult)
    private reconciliationRepository: Repository<ReconciliationResult>,
    @InjectRepository(CasinoTransaction)
    private casinoTransactionRepository: Repository<CasinoTransaction>,
    @InjectRepository(BlockchainTransaction)
    private blockchainTransactionRepository: Repository<BlockchainTransaction>,
  ) {}

  async getReconciliationResults(status?: string) {
    const where = status ? { status: status as ReconciliationStatus } : {};
    return this.reconciliationRepository.find({
      where,
      take: 100,
      order: { created_at: 'DESC' },
      relations: ['casinoTransaction', 'blockchainTransaction'],
    });
  }

  async getStats() {
    const total = await this.reconciliationRepository.count();
    const matched = await this.reconciliationRepository.count({
      where: { status: ReconciliationStatus.MATCHED },
    });
    const mismatched = await this.reconciliationRepository.count({
      where: { status: ReconciliationStatus.MISMATCHED },
    });
    const pending = await this.reconciliationRepository.count({
      where: { status: ReconciliationStatus.PENDING },
    });

    return {
      total,
      matched,
      mismatched,
      pending,
      matchRate: total > 0 ? ((matched / total) * 100).toFixed(2) : 0,
    };
  }

  async getUnmatchedTransactions() {
    // Get casino transactions without reconciliation
    const unmatchedCasino = await this.casinoTransactionRepository
      .createQueryBuilder('ct')
      .leftJoin('reconciliation_results', 'rr', 'ct.id = rr.casino_tx_id')
      .where('rr.id IS NULL')
      .take(50)
      .getMany();

    // Get blockchain transactions without reconciliation
    const unmatchedBlockchain = await this.blockchainTransactionRepository
      .createQueryBuilder('bt')
      .leftJoin('reconciliation_results', 'rr', 'bt.id = rr.blockchain_tx_id')
      .where('rr.id IS NULL')
      .take(50)
      .getMany();

    return {
      casinoTransactions: unmatchedCasino,
      blockchainTransactions: unmatchedBlockchain,
    };
  }

  async runReconciliation() {
    // Basic reconciliation logic - can be enhanced
    return {
      message: 'Reconciliation started',
      status: 'running',
    };
  }
}
