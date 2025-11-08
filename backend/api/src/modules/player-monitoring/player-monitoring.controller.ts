import { Controller, Get, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiQuery } from '@nestjs/swagger';
import { PlayerMonitoringService } from './player-monitoring.service';

@ApiTags('player-monitoring')
@Controller('player-monitoring')
export class PlayerMonitoringController {
  constructor(private readonly playerMonitoringService: PlayerMonitoringService) {}

  @Get('transactions')
  @ApiOperation({ summary: 'Get player transactions for monitoring and reconciliation' })
  @ApiQuery({ name: 'startDate', required: false, description: 'Start date (YYYY-MM-DD)' })
  @ApiQuery({ name: 'endDate', required: false, description: 'End date (YYYY-MM-DD)' })
  @ApiQuery({ name: 'coinType', required: false, description: 'Filter by coin type (BTC, ETH, etc.)' })
  @ApiQuery({ name: 'platform', required: false, description: 'Filter by platform (casino, sportsbook, etc.)' })
  @ApiQuery({ name: 'status', required: false, description: 'Filter by status (pending, completed, etc.)' })
  @ApiQuery({ name: 'playerId', required: false, description: 'Filter by player ID' })
  async getPlayerMonitoringTransactions(
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
    @Query('coinType') coinType?: string,
    @Query('platform') platform?: string,
    @Query('status') status?: string,
    @Query('playerId') playerId?: string,
  ) {
    return this.playerMonitoringService.getPlayerMonitoringTransactions({
      startDate,
      endDate,
      coinType,
      platform,
      status,
      playerId,
    });
  }

  @Get('stats')
  @ApiOperation({ summary: 'Get player monitoring statistics' })
  @ApiQuery({ name: 'startDate', required: false })
  @ApiQuery({ name: 'endDate', required: false })
  async getPlayerMonitoringStats(
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    return this.playerMonitoringService.getPlayerMonitoringStats({ startDate, endDate });
  }
}
