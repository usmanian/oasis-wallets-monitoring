import { Injectable, Logger, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Like } from 'typeorm';
import { PlayerWallet, Currency } from '../../database/entities';
import { NetworkDetectionService } from './network-detection.service';
import { MultiChainBalanceService } from './multi-chain-balance.service';

export interface CreateWalletDto {
  player_id: string;
  wallet_address: string;
  currency: Currency;
  blockchain?: string; // Optional - will be auto-detected if not provided
  label?: string;
}

export interface WalletCreationResult {
  wallet: PlayerWallet;
  detectionMethod: 'manual' | 'auto_detected' | 'balance_check';
  confidence: number;
  alternativeNetworks?: string[];
}

@Injectable()
export class WalletsService {
  private readonly logger = new Logger(WalletsService.name);

  constructor(
    @InjectRepository(PlayerWallet)
    private walletRepository: Repository<PlayerWallet>,
    private networkDetectionService: NetworkDetectionService,
    private multiChainBalanceService: MultiChainBalanceService,
  ) {}

  async getWallets() {
    return this.walletRepository.find({
      take: 100,
      order: { created_at: 'DESC' },
    });
  }

  async getWalletById(id: string) {
    return this.walletRepository.findOne({ where: { id } });
  }

  /**
   * Create wallet with automatic network detection
   */
  async createWallet(data: CreateWalletDto): Promise<WalletCreationResult> {
    this.logger.log(
      `Creating wallet for address: ${data.wallet_address}, currency: ${data.currency}`,
    );

    // Validate required fields
    if (!data.wallet_address || !data.currency) {
      throw new BadRequestException('Wallet address and currency are required');
    }

    // Step 1: Use network detection service to narrow down possibilities
    const detectionResult = await this.networkDetectionService.detectNetwork(
      data.wallet_address,
      data.currency,
      data.blockchain as any,
    );

    this.logger.log(
      `Network detection result: ${detectionResult.detectedNetworks.length} possible network(s) - ${detectionResult.detectedNetworks.join(', ')}`,
    );

    let finalBlockchain = detectionResult.detectedNetworks[0];
    let detectionMethod: 'manual' | 'auto_detected' | 'balance_check' = 'auto_detected';
    let confidence = detectionResult.confidence;
    let alternativeNetworks: string[] = [];

    // Step 2: If multiple networks detected, use balance check to confirm
    if (detectionResult.detectedNetworks.length > 1 && !data.blockchain) {
      this.logger.log('Multiple networks possible - performing balance check...');

      const balanceCheckResult = await this.multiChainBalanceService.checkBalanceAcrossChains(
        data.wallet_address,
        data.currency,
        detectionResult.detectedNetworks,
      );

      if (balanceCheckResult.recommendedNetwork) {
        finalBlockchain = balanceCheckResult.recommendedNetwork;
        confidence = balanceCheckResult.confidence;
        detectionMethod = 'balance_check';
        alternativeNetworks = balanceCheckResult.activeNetworks
          .filter((n) => n !== finalBlockchain)
          .map((n) => n.toString());

        this.logger.log(
          `Balance check complete - recommended: ${finalBlockchain}, active networks: ${balanceCheckResult.activeNetworks.length}`,
        );
      }
    } else if (data.blockchain) {
      detectionMethod = 'manual';
      confidence = 100;
    }

    // Step 3: Create the wallet record
    const wallet = this.walletRepository.create({
      player_id: data.player_id,
      wallet_address: data.wallet_address,
      currency: data.currency,
      blockchain: finalBlockchain,
      label: data.label,
      is_active: true,
    });

    const savedWallet = await this.walletRepository.save(wallet);

    this.logger.log(
      `Wallet created successfully - blockchain: ${finalBlockchain}, confidence: ${confidence}%, method: ${detectionMethod}`,
    );

    return {
      wallet: savedWallet,
      detectionMethod,
      confidence,
      alternativeNetworks,
    };
  }

  /**
   * Bulk create wallets with automatic detection (for CSV import)
   */
  async createWalletsBulk(walletsData: CreateWalletDto[]): Promise<WalletCreationResult[]> {
    this.logger.log(`Bulk creating ${walletsData.length} wallets`);

    const results: WalletCreationResult[] = [];

    // Process wallets in parallel (batch of 5 at a time to avoid overwhelming APIs)
    const batchSize = 5;
    for (let i = 0; i < walletsData.length; i += batchSize) {
      const batch = walletsData.slice(i, i + batchSize);
      const batchResults = await Promise.all(
        batch.map((data) => this.createWallet(data).catch((error) => {
          this.logger.error(`Error creating wallet ${data.wallet_address}: ${error.message}`);
          return null;
        })),
      );

      results.push(...batchResults.filter((r) => r !== null) as WalletCreationResult[]);
    }

    this.logger.log(`Bulk creation complete: ${results.length}/${walletsData.length} wallets created`);
    return results;
  }

  async searchByAddress(address: string) {
    return this.walletRepository.find({
      where: { wallet_address: Like(`%${address}%`) },
    });
  }

  /**
   * Re-detect network for an existing wallet
   */
  async redetectNetwork(walletId: string): Promise<WalletCreationResult> {
    const wallet = await this.walletRepository.findOne({ where: { id: walletId } });
    if (!wallet) {
      throw new BadRequestException('Wallet not found');
    }

    // Clear cache and re-detect
    this.multiChainBalanceService.clearCache();

    const detectionResult = await this.networkDetectionService.detectNetwork(
      wallet.wallet_address,
      wallet.currency,
    );

    if (detectionResult.detectedNetworks.length > 1) {
      const balanceCheckResult = await this.multiChainBalanceService.checkBalanceAcrossChains(
        wallet.wallet_address,
        wallet.currency,
        detectionResult.detectedNetworks,
      );

      if (balanceCheckResult.recommendedNetwork) {
        wallet.blockchain = balanceCheckResult.recommendedNetwork;
        await this.walletRepository.save(wallet);

        return {
          wallet,
          detectionMethod: 'balance_check',
          confidence: balanceCheckResult.confidence,
          alternativeNetworks: balanceCheckResult.activeNetworks
            .filter((n) => n !== balanceCheckResult.recommendedNetwork)
            .map((n) => n.toString()),
        };
      }
    }

    wallet.blockchain = detectionResult.detectedNetworks[0];
    await this.walletRepository.save(wallet);

    return {
      wallet,
      detectionMethod: 'auto_detected',
      confidence: detectionResult.confidence,
    };
  }
}
