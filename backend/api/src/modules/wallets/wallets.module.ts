import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { WalletsController } from './wallets.controller';
import { WalletsService } from './wallets.service';
import { NetworkDetectionService } from './network-detection.service';
import { MultiChainBalanceService } from './multi-chain-balance.service';
import { PlayerWallet, Player } from '../../database/entities';

@Module({
  imports: [TypeOrmModule.forFeature([PlayerWallet, Player])],
  controllers: [WalletsController],
  providers: [
    WalletsService,
    NetworkDetectionService,
    MultiChainBalanceService,
  ],
  exports: [
    WalletsService,
    NetworkDetectionService,
    MultiChainBalanceService,
  ],
})
export class WalletsModule {}
