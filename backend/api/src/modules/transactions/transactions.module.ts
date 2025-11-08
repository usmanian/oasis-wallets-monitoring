import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { TransactionsController } from './transactions.controller';
import { TransactionsService } from './transactions.service';
import { CasinoTransaction, BlockchainTransaction } from '../../database/entities';

@Module({
  imports: [TypeOrmModule.forFeature([CasinoTransaction, BlockchainTransaction])],
  controllers: [TransactionsController],
  providers: [TransactionsService],
  exports: [TransactionsService],
})
export class TransactionsModule {}
