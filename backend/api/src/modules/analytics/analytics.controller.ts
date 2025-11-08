import { Controller, Get, Query } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { AnalyticsService } from './analytics.service';

@ApiTags('analytics')
@Controller('analytics')
export class AnalyticsController {
  constructor(private readonly analyticsService: AnalyticsService) {}

  @Get('dashboard')
  @ApiOperation({ summary: 'Get dashboard analytics' })
  async getDashboard() {
    return this.analyticsService.getDashboardData();
  }

  @Get('charts/transactions')
  @ApiOperation({ summary: 'Get transaction volume chart data' })
  async getTransactionChart(@Query('period') period = '7d') {
    return this.analyticsService.getTransactionChartData(period);
  }
}
