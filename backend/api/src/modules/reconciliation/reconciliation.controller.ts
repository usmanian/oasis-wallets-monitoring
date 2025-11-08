import { Controller, Get, Post, Param, Query } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { ReconciliationService } from './reconciliation.service';

@ApiTags('reconciliation')
@Controller('reconciliation')
export class ReconciliationController {
  constructor(private readonly reconciliationService: ReconciliationService) {}

  @Get()
  @ApiOperation({ summary: 'Get reconciliation results' })
  async getReconciliationResults(@Query('status') status?: string) {
    return this.reconciliationService.getReconciliationResults(status);
  }

  @Get('stats')
  @ApiOperation({ summary: 'Get reconciliation statistics' })
  async getStats() {
    return this.reconciliationService.getStats();
  }

  @Get('unmatched')
  @ApiOperation({ summary: 'Get unmatched transactions' })
  async getUnmatched() {
    return this.reconciliationService.getUnmatchedTransactions();
  }

  @Post('run')
  @ApiOperation({ summary: 'Run reconciliation manually' })
  async runReconciliation() {
    return this.reconciliationService.runReconciliation();
  }
}
