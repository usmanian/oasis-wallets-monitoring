import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ReconciliationController } from './reconciliation.controller';
import { ReconciliationService } from './reconciliation.service';
import { ReconciliationResult, CasinoTransaction, BlockchainTransaction } from '../../database/entities';

@Module({
  imports: [TypeOrmModule.forFeature([ReconciliationResult, CasinoTransaction, BlockchainTransaction])],
  controllers: [ReconciliationController],
  providers: [ReconciliationService],
  exports: [ReconciliationService],
})
export class ReconciliationModule {}
