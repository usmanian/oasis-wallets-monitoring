import { Controller, Get, Post, Body, Param, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiQuery } from '@nestjs/swagger';
import { TransactionsService } from './transactions.service';

@ApiTags('transactions')
@Controller('transactions')
export class TransactionsController {
  constructor(private readonly transactionsService: TransactionsService) {}

  @Get('casino')
  @ApiOperation({ summary: 'Get casino transactions' })
  @ApiQuery({ name: 'limit', required: false })
  @ApiQuery({ name: 'offset', required: false })
  async getCasinoTransactions(@Query('limit') limit = 50, @Query('offset') offset = 0) {
    return this.transactionsService.getCasinoTransactions(limit, offset);
  }

  @Get('blockchain')
  @ApiOperation({ summary: 'Get blockchain transactions' })
  @ApiQuery({ name: 'limit', required: false })
  @ApiQuery({ name: 'offset', required: false })
  async getBlockchainTransactions(@Query('limit') limit = 50, @Query('offset') offset = 0) {
    return this.transactionsService.getBlockchainTransactions(limit, offset);
  }

  @Get('casino/:id')
  @ApiOperation({ summary: 'Get casino transaction by ID' })
  async getCasinoTransaction(@Param('id') id: string) {
    return this.transactionsService.getCasinoTransactionById(id);
  }

  @Get('blockchain/:id')
  @ApiOperation({ summary: 'Get blockchain transaction by ID' })
  async getBlockchainTransaction(@Param('id') id: string) {
    return this.transactionsService.getBlockchainTransactionById(id);
  }

  @Post('casino')
  @ApiOperation({ summary: 'Create casino transaction manually' })
  async createCasinoTransaction(@Body() data: any) {
    return this.transactionsService.createCasinoTransaction(data);
  }
}
