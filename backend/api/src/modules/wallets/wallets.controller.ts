import { Controller, Get, Post, Put, Body, Param, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBody } from '@nestjs/swagger';
import { WalletsService, CreateWalletDto } from './wallets.service';

@ApiTags('wallets')
@Controller('wallets')
export class WalletsController {
  constructor(private readonly walletsService: WalletsService) {}

  @Get()
  @ApiOperation({ summary: 'Get all wallets' })
  async getWallets() {
    return this.walletsService.getWallets();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get wallet by ID' })
  async getWallet(@Param('id') id: string) {
    return this.walletsService.getWalletById(id);
  }

  @Post()
  @ApiOperation({
    summary: 'Create new wallet with automatic network detection',
    description: 'Provide wallet_address and currency. Blockchain network will be automatically detected based on address format and balance checks.'
  })
  @ApiBody({
    schema: {
      type: 'object',
      required: ['player_id', 'wallet_address', 'currency'],
      properties: {
        player_id: { type: 'string', example: '123e4567-e89b-12d3-a456-426614174000' },
        wallet_address: { type: 'string', example: '0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb' },
        currency: { type: 'string', enum: ['BTC', 'ETH', 'BNB', 'USDT', 'USDC', 'MATIC', 'TRX', 'AVAX', 'DAI', 'BUSD'], example: 'USDT' },
        blockchain: { type: 'string', enum: ['ethereum', 'bitcoin', 'bsc', 'polygon', 'tron', 'avalanche', 'arbitrum', 'optimism', 'base'], required: false, description: 'Optional - will be auto-detected if not provided' },
        label: { type: 'string', required: false, example: 'Main Wallet' }
      }
    }
  })
  async createWallet(@Body() data: CreateWalletDto) {
    return this.walletsService.createWallet(data);
  }

  @Post('bulk')
  @ApiOperation({
    summary: 'Bulk create wallets with automatic network detection',
    description: 'Import multiple wallets at once. Useful for CSV imports. Networks will be automatically detected for each wallet.'
  })
  @ApiBody({
    schema: {
      type: 'object',
      required: ['wallets'],
      properties: {
        wallets: {
          type: 'array',
          items: {
            type: 'object',
            required: ['player_id', 'wallet_address', 'currency'],
            properties: {
              player_id: { type: 'string' },
              wallet_address: { type: 'string' },
              currency: { type: 'string', enum: ['BTC', 'ETH', 'BNB', 'USDT', 'USDC', 'MATIC', 'TRX', 'AVAX', 'DAI', 'BUSD'] },
              blockchain: { type: 'string', required: false },
              label: { type: 'string', required: false }
            }
          }
        }
      }
    }
  })
  async createWalletsBulk(@Body() body: { wallets: CreateWalletDto[] }) {
    return this.walletsService.createWalletsBulk(body.wallets);
  }

  @Put(':id/redetect')
  @ApiOperation({
    summary: 'Re-detect blockchain network for existing wallet',
    description: 'Clears cache and performs fresh network detection with balance check'
  })
  async redetectNetwork(@Param('id') id: string) {
    return this.walletsService.redetectNetwork(id);
  }

  @Get('address/:address')
  @ApiOperation({ summary: 'Search wallet by address' })
  async searchByAddress(@Param('address') address: string) {
    return this.walletsService.searchByAddress(address);
  }
}
