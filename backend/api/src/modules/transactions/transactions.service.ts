import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CasinoTransaction, BlockchainTransaction } from '../../database/entities';

@Injectable()
export class TransactionsService {
  constructor(
    @InjectRepository(CasinoTransaction)
    private casinoTransactionRepository: Repository<CasinoTransaction>,
    @InjectRepository(BlockchainTransaction)
    private blockchainTransactionRepository: Repository<BlockchainTransaction>,
  ) {}

  async getCasinoTransactions(limit: number, offset: number) {
    const [transactions, total] = await this.casinoTransactionRepository.findAndCount({
      take: limit,
      skip: offset,
      order: { created_at: 'DESC' },
      relations: ['player'],
    });

    return {
      data: transactions,
      total,
      limit,
      offset,
    };
  }

  async getBlockchainTransactions(limit: number, offset: number) {
    const [transactions, total] = await this.blockchainTransactionRepository.findAndCount({
      take: limit,
      skip: offset,
      order: { created_at: 'DESC' },
    });

    return {
      data: transactions,
      total,
      limit,
      offset,
    };
  }

  async getCasinoTransactionById(id: string) {
    return this.casinoTransactionRepository.findOne({ where: { id } });
  }

  async getBlockchainTransactionById(id: string) {
    return this.blockchainTransactionRepository.findOne({ where: { id } });
  }

  async createCasinoTransaction(data: Partial<CasinoTransaction>) {
    const transaction = this.casinoTransactionRepository.create(data);
    return this.casinoTransactionRepository.save(transaction);
  }
}
