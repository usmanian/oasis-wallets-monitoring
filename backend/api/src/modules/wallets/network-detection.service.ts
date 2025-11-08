import { Injectable, Logger } from '@nestjs/common';
import { Blockchain, Currency } from '../../database/entities/player-wallet.entity';

export interface NetworkDetectionResult {
  detectedNetworks: Blockchain[];
  confidence: number;
  method: 'format' | 'native_currency' | 'balance_check' | 'manual';
  addressFormat: string;
  metadata?: any;
}

export interface AddressValidation {
  isValid: boolean;
  format: string;
  possibleNetworks: Blockchain[];
}

@Injectable()
export class NetworkDetectionService {
  private readonly logger = new Logger(NetworkDetectionService.name);

  // Map currency to their native blockchains
  private readonly NATIVE_CURRENCY_TO_BLOCKCHAIN: Record<string, Blockchain> = {
    [Currency.ETH]: Blockchain.ETHEREUM,
    [Currency.BTC]: Blockchain.BITCOIN,
    [Currency.BNB]: Blockchain.BSC,
    [Currency.MATIC]: Blockchain.POLYGON,
    [Currency.TRX]: Blockchain.TRON,
    [Currency.AVAX]: Blockchain.AVALANCHE,
  };

  // Multi-chain tokens that can exist on multiple networks
  private readonly MULTI_CHAIN_TOKENS: Record<string, Blockchain[]> = {
    [Currency.USDT]: [
      Blockchain.ETHEREUM,
      Blockchain.BSC,
      Blockchain.TRON,
      Blockchain.POLYGON,
      Blockchain.AVALANCHE,
      Blockchain.ARBITRUM,
      Blockchain.OPTIMISM,
    ],
    [Currency.USDC]: [
      Blockchain.ETHEREUM,
      Blockchain.BSC,
      Blockchain.POLYGON,
      Blockchain.AVALANCHE,
      Blockchain.ARBITRUM,
      Blockchain.OPTIMISM,
      Blockchain.BASE,
    ],
    [Currency.DAI]: [Blockchain.ETHEREUM, Blockchain.BSC, Blockchain.POLYGON],
    [Currency.BUSD]: [Blockchain.ETHEREUM, Blockchain.BSC],
  };

  /**
   * Main method to detect blockchain network from wallet address and currency
   */
  async detectNetwork(
    walletAddress: string,
    currency: Currency,
    explicitBlockchain?: Blockchain,
  ): Promise<NetworkDetectionResult> {
    this.logger.log(`Detecting network for address: ${walletAddress}, currency: ${currency}`);

    // If blockchain is explicitly provided, use it
    if (explicitBlockchain) {
      const validation = this.validateAddress(walletAddress, explicitBlockchain);
      if (validation.isValid) {
        return {
          detectedNetworks: [explicitBlockchain],
          confidence: 100,
          method: 'manual',
          addressFormat: validation.format,
        };
      } else {
        this.logger.warn(
          `Provided blockchain ${explicitBlockchain} doesn't match address format for ${walletAddress}`,
        );
      }
    }

    // Step 1: Validate address format
    const addressValidation = this.validateAddressFormat(walletAddress);
    if (!addressValidation.isValid) {
      throw new Error(`Invalid wallet address format: ${walletAddress}`);
    }

    // Step 2: Check if currency is a native token (instant network determination)
    const nativeBlockchain = this.NATIVE_CURRENCY_TO_BLOCKCHAIN[currency];
    if (nativeBlockchain) {
      // Verify address format matches the native blockchain
      const validation = this.validateAddress(walletAddress, nativeBlockchain);
      if (validation.isValid) {
        this.logger.log(`Detected native currency ${currency} on ${nativeBlockchain}`);
        return {
          detectedNetworks: [nativeBlockchain],
          confidence: 100,
          method: 'native_currency',
          addressFormat: validation.format,
        };
      } else {
        throw new Error(
          `Currency ${currency} suggests ${nativeBlockchain}, but address format doesn't match`,
        );
      }
    }

    // Step 3: Handle multi-chain tokens
    const possibleNetworks = this.MULTI_CHAIN_TOKENS[currency];
    if (possibleNetworks) {
      // Filter networks that match the address format
      const compatibleNetworks = possibleNetworks.filter((network) => {
        const validation = this.validateAddress(walletAddress, network);
        return validation.isValid;
      });

      if (compatibleNetworks.length === 0) {
        throw new Error(
          `Address format doesn't match any expected networks for currency ${currency}`,
        );
      }

      this.logger.log(
        `Multi-chain token ${currency} - compatible networks: ${compatibleNetworks.join(', ')}`,
      );

      return {
        detectedNetworks: compatibleNetworks,
        confidence: compatibleNetworks.length === 1 ? 90 : 70,
        method: 'format',
        addressFormat: addressValidation.format,
        metadata: {
          requiresBalanceCheck: compatibleNetworks.length > 1,
          note: 'Multiple compatible networks found. Consider balance check for confirmation.',
        },
      };
    }

    // If we reach here, currency is not recognized
    throw new Error(`Currency ${currency} is not configured in the system`);
  }

  /**
   * Validate if an address matches a specific blockchain format
   */
  private validateAddress(address: string, blockchain: Blockchain): AddressValidation {
    switch (blockchain) {
      case Blockchain.ETHEREUM:
      case Blockchain.BSC:
      case Blockchain.POLYGON:
      case Blockchain.AVALANCHE:
      case Blockchain.ARBITRUM:
      case Blockchain.OPTIMISM:
      case Blockchain.BASE:
        return this.validateEVMAddress(address);

      case Blockchain.BITCOIN:
        return this.validateBitcoinAddress(address);

      case Blockchain.TRON:
        return this.validateTronAddress(address);

      default:
        return {
          isValid: false,
          format: 'unknown',
          possibleNetworks: [],
        };
    }
  }

  /**
   * Validate address format and return possible networks
   */
  private validateAddressFormat(address: string): AddressValidation {
    // Try EVM format
    const evmValidation = this.validateEVMAddress(address);
    if (evmValidation.isValid) {
      return evmValidation;
    }

    // Try Bitcoin format
    const btcValidation = this.validateBitcoinAddress(address);
    if (btcValidation.isValid) {
      return btcValidation;
    }

    // Try Tron format
    const tronValidation = this.validateTronAddress(address);
    if (tronValidation.isValid) {
      return tronValidation;
    }

    return {
      isValid: false,
      format: 'unknown',
      possibleNetworks: [],
    };
  }

  /**
   * Validate EVM-compatible address (Ethereum, BSC, Polygon, etc.)
   */
  private validateEVMAddress(address: string): AddressValidation {
    // EVM addresses: 0x followed by 40 hexadecimal characters
    const evmRegex = /^0x[a-fA-F0-9]{40}$/;

    if (!evmRegex.test(address)) {
      return {
        isValid: false,
        format: 'not_evm',
        possibleNetworks: [],
      };
    }

    // Optional: Validate checksum (EIP-55)
    const isValidChecksum = this.validateEVMChecksum(address);

    return {
      isValid: true,
      format: isValidChecksum ? 'evm_checksummed' : 'evm_lowercase',
      possibleNetworks: [
        Blockchain.ETHEREUM,
        Blockchain.BSC,
        Blockchain.POLYGON,
        Blockchain.AVALANCHE,
        Blockchain.ARBITRUM,
        Blockchain.OPTIMISM,
        Blockchain.BASE,
      ],
    };
  }

  /**
   * Validate EVM address checksum (EIP-55)
   */
  private validateEVMChecksum(address: string): boolean {
    // Simple checksum validation - checks if address has mixed case
    const hasUpperCase = /[A-F]/.test(address.slice(2));
    const hasLowerCase = /[a-f]/.test(address.slice(2));

    // If address is all lowercase or all uppercase (except 0x), it's not checksummed
    if (!hasUpperCase || !hasLowerCase) {
      return false;
    }

    // Full EIP-55 validation would require keccak256 hashing
    // For now, we just check if it has mixed case (indicating checksum attempt)
    return true;
  }

  /**
   * Validate Bitcoin address
   */
  private validateBitcoinAddress(address: string): AddressValidation {
    // Bitcoin addresses can be:
    // - Legacy (P2PKH): starts with 1, 26-35 characters
    // - Script (P2SH): starts with 3, 26-35 characters
    // - SegWit (Bech32): starts with bc1, 42-62 characters

    const legacyRegex = /^[13][a-km-zA-HJ-NP-Z1-9]{25,34}$/;
    const bech32Regex = /^bc1[a-z0-9]{39,59}$/;

    if (legacyRegex.test(address)) {
      return {
        isValid: true,
        format: address[0] === '1' ? 'bitcoin_legacy_p2pkh' : 'bitcoin_legacy_p2sh',
        possibleNetworks: [Blockchain.BITCOIN],
      };
    }

    if (bech32Regex.test(address)) {
      return {
        isValid: true,
        format: 'bitcoin_segwit_bech32',
        possibleNetworks: [Blockchain.BITCOIN],
      };
    }

    return {
      isValid: false,
      format: 'not_bitcoin',
      possibleNetworks: [],
    };
  }

  /**
   * Validate Tron address
   */
  private validateTronAddress(address: string): AddressValidation {
    // Tron addresses: Start with 'T', 34 characters, base58 encoded
    const tronRegex = /^T[a-zA-Z0-9]{33}$/;

    if (!tronRegex.test(address)) {
      return {
        isValid: false,
        format: 'not_tron',
        possibleNetworks: [],
      };
    }

    // Validate base58 characters (Tron uses base58 encoding)
    const base58Regex = /^[1-9A-HJ-NP-Za-km-z]+$/;
    if (!base58Regex.test(address)) {
      return {
        isValid: false,
        format: 'not_tron',
        possibleNetworks: [],
      };
    }

    return {
      isValid: true,
      format: 'tron_base58',
      possibleNetworks: [Blockchain.TRON],
    };
  }

  /**
   * Get possible blockchains for a currency
   */
  getPossibleNetworks(currency: Currency): Blockchain[] {
    // Check if it's a native currency
    const nativeBlockchain = this.NATIVE_CURRENCY_TO_BLOCKCHAIN[currency];
    if (nativeBlockchain) {
      return [nativeBlockchain];
    }

    // Check if it's a multi-chain token
    const multiChainNetworks = this.MULTI_CHAIN_TOKENS[currency];
    if (multiChainNetworks) {
      return multiChainNetworks;
    }

    return [];
  }

  /**
   * Validate if a wallet address and blockchain combination is valid
   */
  isValidCombination(walletAddress: string, blockchain: Blockchain, currency: Currency): boolean {
    try {
      const detection = this.validateAddress(walletAddress, blockchain);
      if (!detection.isValid) {
        return false;
      }

      // Check if currency can exist on this blockchain
      const possibleNetworks = this.getPossibleNetworks(currency);
      return possibleNetworks.includes(blockchain);
    } catch (error) {
      this.logger.error(`Validation error: ${error.message}`);
      return false;
    }
  }
}
