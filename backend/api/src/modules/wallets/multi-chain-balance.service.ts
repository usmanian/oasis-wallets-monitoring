import { Injectable, Logger } from '@nestjs/common';
import { Blockchain, Currency } from '../../database/entities/player-wallet.entity';
import { BlockchainClientFactory } from '../../../../blockchain-monitor/src/clients/blockchain-api-client';

export interface ChainBalanceResult {
  blockchain: Blockchain;
  balance: string;
  hasActivity: boolean;
  error?: string;
}

export interface MultiChainCheckResult {
  walletAddress: string;
  currency: Currency;
  activeNetworks: Blockchain[];
  balanceResults: ChainBalanceResult[];
  recommendedNetwork: Blockchain | null;
  confidence: number;
}

@Injectable()
export class MultiChainBalanceService {
  private readonly logger = new Logger(MultiChainBalanceService.name);
  private balanceCache: Map<string, { result: string; timestamp: number }> = new Map();
  private readonly CACHE_TTL = 5 * 60 * 1000; // 5 minutes

  /**
   * Check wallet balance across multiple chains in parallel
   * Returns networks where wallet has balance > 0 or recent activity
   */
  async checkBalanceAcrossChains(
    walletAddress: string,
    currency: Currency,
    possibleNetworks: Blockchain[],
  ): Promise<MultiChainCheckResult> {
    this.logger.log(
      `Checking balance for ${walletAddress} (${currency}) across ${possibleNetworks.length} networks`,
    );

    // Query all networks in parallel
    const balancePromises = possibleNetworks.map((network) =>
      this.checkSingleNetwork(walletAddress, network, currency),
    );

    const balanceResults = await Promise.all(balancePromises);

    // Find networks with activity (balance > 0)
    const activeNetworks = balanceResults
      .filter((result) => result.hasActivity)
      .map((result) => result.blockchain);

    // Determine recommended network
    const recommendedNetwork = this.selectRecommendedNetwork(balanceResults, currency);

    // Calculate confidence score
    const confidence = this.calculateConfidence(activeNetworks.length, possibleNetworks.length);

    this.logger.log(
      `Balance check complete: ${activeNetworks.length} active network(s) found - ${activeNetworks.join(', ')}`,
    );

    return {
      walletAddress,
      currency,
      activeNetworks,
      balanceResults,
      recommendedNetwork,
      confidence,
    };
  }

  /**
   * Check balance on a single network with caching
   */
  private async checkSingleNetwork(
    walletAddress: string,
    blockchain: Blockchain,
    currency: Currency,
  ): Promise<ChainBalanceResult> {
    const cacheKey = `${walletAddress}-${blockchain}-${currency}`;

    // Check cache first
    const cached = this.balanceCache.get(cacheKey);
    if (cached && Date.now() - cached.timestamp < this.CACHE_TTL) {
      return {
        blockchain,
        balance: cached.result,
        hasActivity: parseFloat(cached.result) > 0,
      };
    }

    try {
      const client = BlockchainClientFactory.createClient(blockchain);
      if (!client) {
        return {
          blockchain,
          balance: '0',
          hasActivity: false,
          error: 'Client not available (API key not configured)',
        };
      }

      const balance = await client.getWalletBalance(walletAddress, currency);
      const balanceNum = parseFloat(balance);

      // Cache the result
      this.balanceCache.set(cacheKey, {
        result: balance,
        timestamp: Date.now(),
      });

      return {
        blockchain,
        balance,
        hasActivity: balanceNum > 0,
      };
    } catch (error: any) {
      this.logger.error(
        `Error checking balance on ${blockchain} for ${walletAddress}: ${error.message}`,
      );
      return {
        blockchain,
        balance: '0',
        hasActivity: false,
        error: error.message,
      };
    }
  }

  /**
   * Select the most appropriate network when multiple have activity
   */
  private selectRecommendedNetwork(
    balanceResults: ChainBalanceResult[],
    currency: Currency,
  ): Blockchain | null {
    // Filter to only active networks
    const activeResults = balanceResults.filter((r) => r.hasActivity);

    if (activeResults.length === 0) {
      return null;
    }

    if (activeResults.length === 1) {
      return activeResults[0].blockchain;
    }

    // Multiple active networks - apply priority rules

    // Priority 1: Prefer network matching the currency's native chain
    const nativeCurrencyPriority: Record<string, Blockchain[]> = {
      [Currency.ETH]: [Blockchain.ETHEREUM],
      [Currency.BTC]: [Blockchain.BITCOIN],
      [Currency.BNB]: [Blockchain.BSC],
      [Currency.MATIC]: [Blockchain.POLYGON],
      [Currency.TRX]: [Blockchain.TRON],
      [Currency.AVAX]: [Blockchain.AVALANCHE],
    };

    const nativeChain = nativeCurrencyPriority[currency]?.[0];
    if (nativeChain) {
      const nativeResult = activeResults.find((r) => r.blockchain === nativeChain);
      if (nativeResult) {
        this.logger.log(`Selected native chain ${nativeChain} for currency ${currency}`);
        return nativeChain;
      }
    }

    // Priority 2: For stablecoins, prefer network with highest balance
    if ([Currency.USDT, Currency.USDC, Currency.DAI, Currency.BUSD].includes(currency)) {
      const maxBalanceResult = activeResults.reduce((max, current) =>
        parseFloat(current.balance) > parseFloat(max.balance) ? current : max,
      );
      this.logger.log(
        `Selected ${maxBalanceResult.blockchain} for ${currency} (highest balance: ${maxBalanceResult.balance})`,
      );
      return maxBalanceResult.blockchain;
    }

    // Priority 3: Prefer lower-cost chains for general tokens
    const chainPriority = [
      Blockchain.POLYGON,     // Lowest fees
      Blockchain.BSC,         // Low fees
      Blockchain.ARBITRUM,    // L2, low fees
      Blockchain.OPTIMISM,    // L2, low fees
      Blockchain.BASE,        // L2, low fees
      Blockchain.AVALANCHE,   // Medium fees
      Blockchain.ETHEREUM,    // Highest fees
    ];

    for (const preferredChain of chainPriority) {
      const match = activeResults.find((r) => r.blockchain === preferredChain);
      if (match) {
        this.logger.log(`Selected ${preferredChain} based on fee priority`);
        return preferredChain;
      }
    }

    // Fallback: return first active network
    return activeResults[0].blockchain;
  }

  /**
   * Calculate confidence score for network detection
   */
  private calculateConfidence(activeCount: number, totalChecked: number): number {
    if (activeCount === 0) {
      return 0; // No networks found
    }

    if (activeCount === 1) {
      return 100; // Single network found - highest confidence
    }

    // Multiple networks - confidence decreases with more options
    // 2 networks: 85%, 3 networks: 70%, etc.
    return Math.max(50, 100 - (activeCount - 1) * 15);
  }

  /**
   * Clear cache (useful for testing or forced refresh)
   */
  clearCache() {
    this.balanceCache.clear();
    this.logger.log('Balance cache cleared');
  }

  /**
   * Get cache statistics
   */
  getCacheStats() {
    return {
      size: this.balanceCache.size,
      entries: Array.from(this.balanceCache.keys()),
    };
  }
}
