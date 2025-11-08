import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PlayerMonitoringController } from './player-monitoring.controller';
import { PlayerMonitoringService } from './player-monitoring.service';
import { CasinoTransaction } from '../../database/entities';

@Module({
  imports: [TypeOrmModule.forFeature([CasinoTransaction])],
  controllers: [PlayerMonitoringController],
  providers: [PlayerMonitoringService],
  exports: [PlayerMonitoringService],
})
export class PlayerMonitoringModule {}
