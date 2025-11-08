import axios, { AxiosInstance } from 'axios';

export interface BlockchainTransaction {
  txHash: string;
  walletAddress: string;
  blockchain: string;
  fromAddress: string;
  toAddress: string;
  amount: string;
  currency: string;
  blockNumber: number;
  blockTimestamp: Date;
  confirmations: number;
  gasUsed?: string;
  gasPrice?: string;
  transactionFee?: string;
  isIncoming: boolean;
}

export abstract class BlockchainAPIClient {
  protected client: AxiosInstance;
  protected apiKey: string;
  protected baseURL: string;

  constructor(apiKey: string, baseURL: string) {
    this.apiKey = apiKey;
    this.baseURL = baseURL;
    this.client = axios.create({
      baseURL: this.baseURL,
      timeout: 10000,
    });
  }

  abstract getTransactions(address: string, startBlock?: number): Promise<BlockchainTransaction[]>;
  abstract normalizeTransaction(rawTx: any, walletAddress: string): BlockchainTransaction;
  abstract getWalletBalance(address: string, currency?: string): Promise<string>;

  protected async makeRequest(endpoint: string, params: any = {}) {
    try {
      const response = await this.client.get(endpoint, { params });
      return response.data;
    } catch (error: any) {
      console.error(`API request failed: ${error.message}`);
      throw error;
    }
  }
}

// Ethereum (Etherscan API)
export class EtherscanClient extends BlockchainAPIClient {
  constructor(apiKey: string) {
    super(apiKey, 'https://api.etherscan.io/api');
  }

  async getTransactions(address: string, startBlock: number = 0): Promise<BlockchainTransaction[]> {
    const params = {
      module: 'account',
      action: 'txlist',
      address: address,
      startblock: startBlock,
      endblock: 99999999,
      sort: 'desc',
      apikey: this.apiKey,
    };

    const data = await this.makeRequest('', params);

    if (data.status !== '1') {
      console.log(`No transactions found for ${address}`);
      return [];
    }

    return data.result.map((tx: any) => this.normalizeTransaction(tx, address));
  }

  normalizeTransaction(rawTx: any, walletAddress: string): BlockchainTransaction {
    const isIncoming = rawTx.to.toLowerCase() === walletAddress.toLowerCase();
    const amount = (parseInt(rawTx.value) / 1e18).toString(); // Wei to ETH
    const gasCost = (parseInt(rawTx.gasUsed) * parseInt(rawTx.gasPrice)) / 1e18;

    return {
      txHash: rawTx.hash,
      walletAddress: walletAddress,
      blockchain: 'ethereum',
      fromAddress: rawTx.from,
      toAddress: rawTx.to,
      amount: amount,
      currency: 'ETH',
      blockNumber: parseInt(rawTx.blockNumber),
      blockTimestamp: new Date(parseInt(rawTx.timeStamp) * 1000),
      confirmations: parseInt(rawTx.confirmations),
      gasUsed: rawTx.gasUsed,
      gasPrice: rawTx.gasPrice,
      transactionFee: gasCost.toString(),
      isIncoming: isIncoming,
    };
  }

  async getWalletBalance(address: string, currency?: string): Promise<string> {
    try {
      const params = {
        module: 'account',
        action: 'balance',
        address: address,
        tag: 'latest',
        apikey: this.apiKey,
      };

      const data = await this.makeRequest('', params);

      if (data.status === '1') {
        const balanceInEther = (parseInt(data.result) / 1e18).toString();
        return balanceInEther;
      }

      return '0';
    } catch (error: any) {
      console.error(`Error fetching Ethereum balance for ${address}:`, error.message);
      return '0';
    }
  }
}

// BSC (BscScan API)
export class BSCScanClient extends BlockchainAPIClient {
  constructor(apiKey: string) {
    super(apiKey, 'https://api.bscscan.com/api');
  }

  async getTransactions(address: string, startBlock: number = 0): Promise<BlockchainTransaction[]> {
    const params = {
      module: 'account',
      action: 'txlist',
      address: address,
      startblock: startBlock,
      endblock: 99999999,
      sort: 'desc',
      apikey: this.apiKey,
    };

    const data = await this.makeRequest('', params);

    if (data.status !== '1') {
      console.log(`No transactions found for ${address}`);
      return [];
    }

    return data.result.map((tx: any) => this.normalizeTransaction(tx, address));
  }

  normalizeTransaction(rawTx: any, walletAddress: string): BlockchainTransaction {
    const isIncoming = rawTx.to.toLowerCase() === walletAddress.toLowerCase();
    const amount = (parseInt(rawTx.value) / 1e18).toString(); // Wei to BNB
    const gasCost = (parseInt(rawTx.gasUsed) * parseInt(rawTx.gasPrice)) / 1e18;

    return {
      txHash: rawTx.hash,
      walletAddress: walletAddress,
      blockchain: 'bsc',
      fromAddress: rawTx.from,
      toAddress: rawTx.to,
      amount: amount,
      currency: 'BNB',
      blockNumber: parseInt(rawTx.blockNumber),
      blockTimestamp: new Date(parseInt(rawTx.timeStamp) * 1000),
      confirmations: parseInt(rawTx.confirmations),
      gasUsed: rawTx.gasUsed,
      gasPrice: rawTx.gasPrice,
      transactionFee: gasCost.toString(),
      isIncoming: isIncoming,
    };
  }

  async getWalletBalance(address: string, currency?: string): Promise<string> {
    try {
      const params = {
        module: 'account',
        action: 'balance',
        address: address,
        tag: 'latest',
        apikey: this.apiKey,
      };

      const data = await this.makeRequest('', params);

      if (data.status === '1') {
        const balanceInBNB = (parseInt(data.result) / 1e18).toString();
        return balanceInBNB;
      }

      return '0';
    } catch (error: any) {
      console.error(`Error fetching BSC balance for ${address}:`, error.message);
      return '0';
    }
  }
}

// Polygon (PolygonScan API)
export class PolygonScanClient extends BlockchainAPIClient {
  constructor(apiKey: string) {
    super(apiKey, 'https://api.polygonscan.com/api');
  }

  async getTransactions(address: string, startBlock: number = 0): Promise<BlockchainTransaction[]> {
    const params = {
      module: 'account',
      action: 'txlist',
      address: address,
      startblock: startBlock,
      endblock: 99999999,
      sort: 'desc',
      apikey: this.apiKey,
    };

    const data = await this.makeRequest('', params);

    if (data.status !== '1') {
      console.log(`No transactions found for ${address}`);
      return [];
    }

    return data.result.map((tx: any) => this.normalizeTransaction(tx, address));
  }

  normalizeTransaction(rawTx: any, walletAddress: string): BlockchainTransaction {
    const isIncoming = rawTx.to.toLowerCase() === walletAddress.toLowerCase();
    const amount = (parseInt(rawTx.value) / 1e18).toString(); // Wei to MATIC
    const gasCost = (parseInt(rawTx.gasUsed) * parseInt(rawTx.gasPrice)) / 1e18;

    return {
      txHash: rawTx.hash,
      walletAddress: walletAddress,
      blockchain: 'polygon',
      fromAddress: rawTx.from,
      toAddress: rawTx.to,
      amount: amount,
      currency: 'MATIC',
      blockNumber: parseInt(rawTx.blockNumber),
      blockTimestamp: new Date(parseInt(rawTx.timeStamp) * 1000),
      confirmations: parseInt(rawTx.confirmations),
      gasUsed: rawTx.gasUsed,
      gasPrice: rawTx.gasPrice,
      transactionFee: gasCost.toString(),
      isIncoming: isIncoming,
    };
  }

  async getWalletBalance(address: string, currency?: string): Promise<string> {
    try {
      const params = {
        module: 'account',
        action: 'balance',
        address: address,
        tag: 'latest',
        apikey: this.apiKey,
      };

      const data = await this.makeRequest('', params);

      if (data.status === '1') {
        const balanceInMatic = (parseInt(data.result) / 1e18).toString();
        return balanceInMatic;
      }

      return '0';
    } catch (error: any) {
      console.error(`Error fetching Polygon balance for ${address}:`, error.message);
      return '0';
    }
  }
}

// Avalanche (Snowtrace API)
export class SnowtraceClient extends BlockchainAPIClient {
  constructor(apiKey: string) {
    super(apiKey, 'https://api.snowtrace.io/api');
  }

  async getTransactions(address: string, startBlock: number = 0): Promise<BlockchainTransaction[]> {
    const params = {
      module: 'account',
      action: 'txlist',
      address: address,
      startblock: startBlock,
      endblock: 99999999,
      sort: 'desc',
      apikey: this.apiKey,
    };

    const data = await this.makeRequest('', params);

    if (data.status !== '1') {
      console.log(`No transactions found for ${address}`);
      return [];
    }

    return data.result.map((tx: any) => this.normalizeTransaction(tx, address));
  }

  normalizeTransaction(rawTx: any, walletAddress: string): BlockchainTransaction {
    const isIncoming = rawTx.to.toLowerCase() === walletAddress.toLowerCase();
    const amount = (parseInt(rawTx.value) / 1e18).toString(); // Wei to AVAX
    const gasCost = (parseInt(rawTx.gasUsed) * parseInt(rawTx.gasPrice)) / 1e18;

    return {
      txHash: rawTx.hash,
      walletAddress: walletAddress,
      blockchain: 'avalanche',
      fromAddress: rawTx.from,
      toAddress: rawTx.to,
      amount: amount,
      currency: 'AVAX',
      blockNumber: parseInt(rawTx.blockNumber),
      blockTimestamp: new Date(parseInt(rawTx.timeStamp) * 1000),
      confirmations: parseInt(rawTx.confirmations),
      gasUsed: rawTx.gasUsed,
      gasPrice: rawTx.gasPrice,
      transactionFee: gasCost.toString(),
      isIncoming: isIncoming,
    };
  }

  async getWalletBalance(address: string, currency?: string): Promise<string> {
    try {
      const params = {
        module: 'account',
        action: 'balance',
        address: address,
        tag: 'latest',
        apikey: this.apiKey,
      };

      const data = await this.makeRequest('', params);

      if (data.status === '1') {
        const balanceInAvax = (parseInt(data.result) / 1e18).toString();
        return balanceInAvax;
      }

      return '0';
    } catch (error: any) {
      console.error(`Error fetching Avalanche balance for ${address}:`, error.message);
      return '0';
    }
  }
}

// Alchemy (Enhanced Ethereum API + Bitcoin)
export class AlchemyClient extends BlockchainAPIClient {
  private network: 'ethereum' | 'bitcoin';

  constructor(apiKey: string, network: 'ethereum' | 'bitcoin' = 'ethereum') {
    const baseURL = network === 'bitcoin'
      ? `https://btc-mainnet.g.alchemy.com/v2/${apiKey}`
      : `https://eth-mainnet.g.alchemy.com/v2/${apiKey}`;
    super(apiKey, baseURL);
    this.network = network;
  }

  async getTransactions(address: string, startBlock: number = 0): Promise<BlockchainTransaction[]> {
    try {
      // Alchemy uses a different endpoint structure
      const params = {
        jsonrpc: '2.0',
        method: 'alchemy_getAssetTransfers',
        params: [
          {
            fromBlock: `0x${startBlock.toString(16)}`,
            toBlock: 'latest',
            toAddress: address,
            category: ['external', 'internal', 'erc20', 'erc721', 'erc1155'],
            withMetadata: true,
            excludeZeroValue: false,
            maxCount: '0x3e8', // 1000 transactions
          },
        ],
        id: 1,
      };

      const response = await this.client.post('', params);
      const transfers = response.data.result?.transfers || [];

      if (transfers.length === 0) {
        console.log(`No transactions found for ${address}`);
        return [];
      }

      return transfers.map((tx: any) => this.normalizeTransaction(tx, address));
    } catch (error: any) {
      console.error(`Alchemy API error for ${address}:`, error.message);
      return [];
    }
  }

  normalizeTransaction(rawTx: any, walletAddress: string): BlockchainTransaction {
    const isIncoming = rawTx.to?.toLowerCase() === walletAddress.toLowerCase();
    const amount = parseFloat(rawTx.value || '0').toString();

    // Extract timestamp from metadata
    const blockTimestamp = rawTx.metadata?.blockTimestamp
      ? new Date(rawTx.metadata.blockTimestamp)
      : new Date();

    return {
      txHash: rawTx.hash || rawTx.uniqueId,
      walletAddress: walletAddress,
      blockchain: this.network === 'bitcoin' ? 'bitcoin' : 'ethereum',
      fromAddress: rawTx.from || '',
      toAddress: rawTx.to || '',
      amount: amount,
      currency: rawTx.asset || (this.network === 'bitcoin' ? 'BTC' : 'ETH'),
      blockNumber: parseInt(rawTx.blockNum, 16) || 0,
      blockTimestamp: blockTimestamp,
      confirmations: 12, // Alchemy doesn't provide confirmations directly
      transactionFee: '0', // Fee info not in asset transfer API
      isIncoming: isIncoming,
    };
  }

  async getWalletBalance(address: string, currency?: string): Promise<string> {
    try {
      if (this.network === 'bitcoin') {
        // Bitcoin balance check using Alchemy
        const params = {
          jsonrpc: '2.0',
          method: 'btc_getBalance',
          params: [address],
          id: 1,
        };

        const response = await this.client.post('', params);
        const balanceInSatoshis = response.data.result || 0;
        const balanceInBTC = (balanceInSatoshis / 1e8).toString(); // Satoshis to BTC
        return balanceInBTC;
      } else {
        // Ethereum balance check using Alchemy
        const params = {
          jsonrpc: '2.0',
          method: 'eth_getBalance',
          params: [address, 'latest'],
          id: 1,
        };

        const response = await this.client.post('', params);
        const balanceInWei = parseInt(response.data.result, 16);
        const balanceInEther = (balanceInWei / 1e18).toString();
        return balanceInEther;
      }
    } catch (error: any) {
      console.error(
        `Error fetching ${this.network} balance for ${address}:`,
        error.message,
      );
      return '0';
    }
  }
}

// Tron (Trongrid API with TRC20 support)
export class TrongridClient extends BlockchainAPIClient {
  constructor(apiKey: string) {
    super(apiKey, 'https://api.trongrid.io');
    // Add API key header for Trongrid
    this.client.defaults.headers.common['TRON-PRO-API-KEY'] = apiKey;
  }

  async getTransactions(address: string, startBlock: number = 0): Promise<BlockchainTransaction[]> {
    try {
      const allTransactions: BlockchainTransaction[] = [];

      // Get TRX transactions (native transfers)
      const trxTxs = await this.getTRXTransactions(address);
      allTransactions.push(...trxTxs);

      // Get TRC20 token transactions
      const trc20Txs = await this.getTRC20Transactions(address);
      allTransactions.push(...trc20Txs);

      // Sort by timestamp (most recent first)
      allTransactions.sort((a, b) => b.blockTimestamp.getTime() - a.blockTimestamp.getTime());

      return allTransactions.slice(0, 200); // Limit to 200 most recent
    } catch (error: any) {
      console.error('Trongrid API error:', error.message);
      return [];
    }
  }

  private async getTRXTransactions(address: string): Promise<BlockchainTransaction[]> {
    try {
      const endpoint = `/v1/accounts/${address}/transactions`;
      const params = {
        limit: 200,
        only_confirmed: true,
      };

      const data = await this.makeRequest(endpoint, params);

      if (!data.data || data.data.length === 0) {
        return [];
      }

      return data.data
        .filter((tx: any) => {
          // Filter for successful TRX transfer transactions
          return (
            tx.ret &&
            tx.ret[0]?.contractRet === 'SUCCESS' &&
            tx.raw_data?.contract[0]?.type === 'TransferContract'
          );
        })
        .map((tx: any) => this.normalizeTRXTransaction(tx, address));
    } catch (error) {
      console.error('Error fetching TRX transactions:', error);
      return [];
    }
  }

  private async getTRC20Transactions(address: string): Promise<BlockchainTransaction[]> {
    try {
      const endpoint = `/v1/accounts/${address}/transactions/trc20`;
      const params = {
        limit: 200,
        only_confirmed: true,
      };

      const data = await this.makeRequest(endpoint, params);

      if (!data.data || data.data.length === 0) {
        return [];
      }

      return data.data.map((tx: any) => this.normalizeTRC20Transaction(tx, address));
    } catch (error) {
      console.error('Error fetching TRC20 transactions:', error);
      return [];
    }
  }

  private normalizeTRXTransaction(rawTx: any, walletAddress: string): BlockchainTransaction {
    const contract = rawTx.raw_data.contract[0];
    const value = contract.parameter.value;
    const amount = (parseInt(value.amount || '0') / 1e6).toString(); // Sun to TRX
    const isIncoming = this.base58ToHex(value.to_address) === walletAddress || value.to_address === walletAddress;

    return {
      txHash: rawTx.txID,
      walletAddress: walletAddress,
      blockchain: 'tron',
      fromAddress: value.owner_address || '',
      toAddress: value.to_address || '',
      amount: amount,
      currency: 'TRX',
      blockNumber: rawTx.blockNumber || 0,
      blockTimestamp: new Date(rawTx.block_timestamp),
      confirmations: 1, // Tron doesn't provide confirmations in this API
      transactionFee: ((rawTx.ret?.[0]?.fee || 0) / 1e6).toString(),
      isIncoming: isIncoming,
    };
  }

  private normalizeTRC20Transaction(rawTx: any, walletAddress: string): BlockchainTransaction {
    // TRC20 uses different decimal places depending on the token
    const decimals = rawTx.token_info?.decimals || 6;
    const amount = (parseInt(rawTx.value || '0') / Math.pow(10, decimals)).toString();
    const isIncoming = rawTx.to === walletAddress;

    return {
      txHash: rawTx.transaction_id,
      walletAddress: walletAddress,
      blockchain: 'tron',
      fromAddress: rawTx.from || '',
      toAddress: rawTx.to || '',
      amount: amount,
      currency: rawTx.token_info?.symbol || rawTx.token_info?.name || 'TRC20',
      blockNumber: rawTx.block || 0,
      blockTimestamp: new Date(rawTx.block_timestamp),
      confirmations: 1,
      transactionFee: '0', // TRC20 transfers may have fees paid in TRX
      isIncoming: isIncoming,
    };
  }

  private base58ToHex(base58: string): string {
    // Simple conversion for comparison (Tron addresses can be in base58 or hex)
    return base58;
  }

  normalizeTransaction(rawTx: any, walletAddress: string): BlockchainTransaction {
    // This method is required by the abstract class but we use specific methods above
    return this.normalizeTRXTransaction(rawTx, walletAddress);
  }

  async getWalletBalance(address: string, currency?: string): Promise<string> {
    try {
      const endpoint = `/v1/accounts/${address}`;
      const data = await this.makeRequest(endpoint, {});

      if (data && data.data && data.data.length > 0) {
        const account = data.data[0];
        const balanceInTRX = ((account.balance || 0) / 1e6).toString(); // Sun to TRX
        return balanceInTRX;
      }

      return '0';
    } catch (error: any) {
      console.error(`Error fetching Tron balance for ${address}:`, error.message);
      return '0';
    }
  }
}

// Tronscan API Client (alternative/backup to Trongrid)
export class TronscanClient extends BlockchainAPIClient {
  constructor(apiKey: string) {
    super(apiKey, 'https://apilist.tronscan.org/api');
  }

  async getTransactions(address: string, startBlock: number = 0): Promise<BlockchainTransaction[]> {
    try {
      const allTransactions: BlockchainTransaction[] = [];

      // Get all transactions (TRX and TRC20)
      const endpoint = '/transaction';
      const params = {
        sort: '-timestamp',
        count: true,
        limit: 200,
        start: 0,
        address: address,
      };

      const data = await this.makeRequest(endpoint, params);

      if (!data.data || data.data.length === 0) {
        console.log(`No transactions found for ${address}`);
        return [];
      }

      return data.data
        .filter((tx: any) => tx.contractRet === 'SUCCESS')
        .map((tx: any) => this.normalizeTransaction(tx, address));
    } catch (error: any) {
      console.error(`Tronscan API error for ${address}:`, error.message);
      return [];
    }
  }

  normalizeTransaction(rawTx: any, walletAddress: string): BlockchainTransaction {
    // Determine if it's TRC20 or native TRX
    const isTRC20 = rawTx.contractType === 31; // TriggerSmartContract type
    let amount = '0';
    let currency = 'TRX';
    let fromAddress = rawTx.ownerAddress || '';
    let toAddress = rawTx.toAddress || '';
    let isIncoming = toAddress.toLowerCase() === walletAddress.toLowerCase();

    if (isTRC20 && rawTx.trigger_info) {
      // TRC20 token transfer
      const decimals = rawTx.tokenInfo?.tokenDecimal || 6;
      amount = (parseInt(rawTx.trigger_info.parameter?._value || '0') / Math.pow(10, decimals)).toString();
      currency = rawTx.tokenInfo?.tokenAbbr || 'TRC20';
      toAddress = rawTx.trigger_info.parameter?._to || toAddress;
      isIncoming = toAddress.toLowerCase() === walletAddress.toLowerCase();
    } else {
      // Native TRX transfer
      amount = ((rawTx.amount || 0) / 1e6).toString();
    }

    return {
      txHash: rawTx.hash,
      walletAddress: walletAddress,
      blockchain: 'tron',
      fromAddress: fromAddress,
      toAddress: toAddress,
      amount: amount,
      currency: currency,
      blockNumber: rawTx.block || 0,
      blockTimestamp: new Date(rawTx.timestamp),
      confirmations: rawTx.confirmed ? 1 : 0,
      transactionFee: ((rawTx.cost?.net_fee || 0) / 1e6).toString(),
      isIncoming: isIncoming,
    };
  }

  async getWalletBalance(address: string, currency?: string): Promise<string> {
    try {
      const endpoint = `/account`;
      const params = {
        address: address,
      };

      const data = await this.makeRequest(endpoint, params);

      if (data && data.balance !== undefined) {
        const balanceInTRX = (data.balance / 1e6).toString(); // Sun to TRX
        return balanceInTRX;
      }

      return '0';
    } catch (error: any) {
      console.error(`Error fetching Tronscan balance for ${address}:`, error.message);
      return '0';
    }
  }
}

// Arbitrum (Arbiscan API - Etherscan v2)
export class ArbiscanClient extends BlockchainAPIClient {
  constructor(apiKey: string) {
    super(apiKey, 'https://api.arbiscan.io/api');
  }

  async getTransactions(address: string, startBlock: number = 0): Promise<BlockchainTransaction[]> {
    const params = {
      module: 'account',
      action: 'txlist',
      address: address,
      startblock: startBlock,
      endblock: 99999999,
      sort: 'desc',
      apikey: this.apiKey,
    };

    const data = await this.makeRequest('', params);

    if (data.status !== '1') {
      console.log(`No transactions found for ${address}`);
      return [];
    }

    return data.result.map((tx: any) => this.normalizeTransaction(tx, address));
  }

  normalizeTransaction(rawTx: any, walletAddress: string): BlockchainTransaction {
    const isIncoming = rawTx.to.toLowerCase() === walletAddress.toLowerCase();
    const amount = (parseInt(rawTx.value) / 1e18).toString(); // Wei to ETH
    const gasCost = (parseInt(rawTx.gasUsed) * parseInt(rawTx.gasPrice)) / 1e18;

    return {
      txHash: rawTx.hash,
      walletAddress: walletAddress,
      blockchain: 'arbitrum',
      fromAddress: rawTx.from,
      toAddress: rawTx.to,
      amount: amount,
      currency: 'ETH',
      blockNumber: parseInt(rawTx.blockNumber),
      blockTimestamp: new Date(parseInt(rawTx.timeStamp) * 1000),
      confirmations: parseInt(rawTx.confirmations),
      gasUsed: rawTx.gasUsed,
      gasPrice: rawTx.gasPrice,
      transactionFee: gasCost.toString(),
      isIncoming: isIncoming,
    };
  }

  async getWalletBalance(address: string, currency?: string): Promise<string> {
    try {
      const params = {
        module: 'account',
        action: 'balance',
        address: address,
        tag: 'latest',
        apikey: this.apiKey,
      };

      const data = await this.makeRequest('', params);

      if (data.status === '1') {
        const balanceInEther = (parseInt(data.result) / 1e18).toString();
        return balanceInEther;
      }

      return '0';
    } catch (error: any) {
      console.error(`Error fetching Arbitrum balance for ${address}:`, error.message);
      return '0';
    }
  }
}

// Optimism (Optimistic Etherscan API - Etherscan v2)
export class OptimismEtherscanClient extends BlockchainAPIClient {
  constructor(apiKey: string) {
    super(apiKey, 'https://api-optimistic.etherscan.io/api');
  }

  async getTransactions(address: string, startBlock: number = 0): Promise<BlockchainTransaction[]> {
    const params = {
      module: 'account',
      action: 'txlist',
      address: address,
      startblock: startBlock,
      endblock: 99999999,
      sort: 'desc',
      apikey: this.apiKey,
    };

    const data = await this.makeRequest('', params);

    if (data.status !== '1') {
      console.log(`No transactions found for ${address}`);
      return [];
    }

    return data.result.map((tx: any) => this.normalizeTransaction(tx, address));
  }

  normalizeTransaction(rawTx: any, walletAddress: string): BlockchainTransaction {
    const isIncoming = rawTx.to.toLowerCase() === walletAddress.toLowerCase();
    const amount = (parseInt(rawTx.value) / 1e18).toString(); // Wei to ETH
    const gasCost = (parseInt(rawTx.gasUsed) * parseInt(rawTx.gasPrice)) / 1e18;

    return {
      txHash: rawTx.hash,
      walletAddress: walletAddress,
      blockchain: 'optimism',
      fromAddress: rawTx.from,
      toAddress: rawTx.to,
      amount: amount,
      currency: 'ETH',
      blockNumber: parseInt(rawTx.blockNumber),
      blockTimestamp: new Date(parseInt(rawTx.timeStamp) * 1000),
      confirmations: parseInt(rawTx.confirmations),
      gasUsed: rawTx.gasUsed,
      gasPrice: rawTx.gasPrice,
      transactionFee: gasCost.toString(),
      isIncoming: isIncoming,
    };
  }

  async getWalletBalance(address: string, currency?: string): Promise<string> {
    try {
      const params = {
        module: 'account',
        action: 'balance',
        address: address,
        tag: 'latest',
        apikey: this.apiKey,
      };

      const data = await this.makeRequest('', params);

      if (data.status === '1') {
        const balanceInEther = (parseInt(data.result) / 1e18).toString();
        return balanceInEther;
      }

      return '0';
    } catch (error: any) {
      console.error(`Error fetching Optimism balance for ${address}:`, error.message);
      return '0';
    }
  }
}

// Base (Basescan API - Etherscan v2)
export class BasescanClient extends BlockchainAPIClient {
  constructor(apiKey: string) {
    super(apiKey, 'https://api.basescan.org/api');
  }

  async getTransactions(address: string, startBlock: number = 0): Promise<BlockchainTransaction[]> {
    const params = {
      module: 'account',
      action: 'txlist',
      address: address,
      startblock: startBlock,
      endblock: 99999999,
      sort: 'desc',
      apikey: this.apiKey,
    };

    const data = await this.makeRequest('', params);

    if (data.status !== '1') {
      console.log(`No transactions found for ${address}`);
      return [];
    }

    return data.result.map((tx: any) => this.normalizeTransaction(tx, address));
  }

  normalizeTransaction(rawTx: any, walletAddress: string): BlockchainTransaction {
    const isIncoming = rawTx.to.toLowerCase() === walletAddress.toLowerCase();
    const amount = (parseInt(rawTx.value) / 1e18).toString(); // Wei to ETH
    const gasCost = (parseInt(rawTx.gasUsed) * parseInt(rawTx.gasPrice)) / 1e18;

    return {
      txHash: rawTx.hash,
      walletAddress: walletAddress,
      blockchain: 'base',
      fromAddress: rawTx.from,
      toAddress: rawTx.to,
      amount: amount,
      currency: 'ETH',
      blockNumber: parseInt(rawTx.blockNumber),
      blockTimestamp: new Date(parseInt(rawTx.timeStamp) * 1000),
      confirmations: parseInt(rawTx.confirmations),
      gasUsed: rawTx.gasUsed,
      gasPrice: rawTx.gasPrice,
      transactionFee: gasCost.toString(),
      isIncoming: isIncoming,
    };
  }

  async getWalletBalance(address: string, currency?: string): Promise<string> {
    try {
      const params = {
        module: 'account',
        action: 'balance',
        address: address,
        tag: 'latest',
        apikey: this.apiKey,
      };

      const data = await this.makeRequest('', params);

      if (data.status === '1') {
        const balanceInEther = (parseInt(data.result) / 1e18).toString();
        return balanceInEther;
      }

      return '0';
    } catch (error: any) {
      console.error(`Error fetching Base balance for ${address}:`, error.message);
      return '0';
    }
  }
}

// Factory function to create appropriate client
export class BlockchainClientFactory {
  static createClient(blockchain: string): BlockchainAPIClient | null {
    const apiKeys = {
      ethereum: process.env.ETHERSCAN_API_KEY,
      alchemy: process.env.ALCHEMY_API_KEY,
      bsc: process.env.ETHERSCAN_API_KEY, // BSC uses Etherscan v2
      polygon: process.env.ETHERSCAN_API_KEY, // Polygon uses Etherscan v2
      avalanche: process.env.ETHERSCAN_API_KEY, // Avalanche uses Etherscan v2
      arbitrum: process.env.ETHERSCAN_API_KEY, // Arbitrum uses Etherscan v2
      optimism: process.env.ETHERSCAN_API_KEY, // Optimism uses Etherscan v2
      base: process.env.ETHERSCAN_API_KEY, // Base uses Etherscan v2
      trongrid: process.env.TRONGRID_API_KEY,
      tronscan: process.env.TRONSCAN_API_KEY,
    };

    const blockchain_lower = blockchain.toLowerCase();

    switch (blockchain_lower) {
      case 'ethereum': {
        // Prefer Etherscan (primary), Alchemy as backup
        const etherscanKey = apiKeys.ethereum;
        const alchemyKey = apiKeys.alchemy;

        if (etherscanKey && etherscanKey !== 'your_api_key_here' && etherscanKey !== '') {
          console.log(`   Using Etherscan API for Ethereum`);
          return new EtherscanClient(etherscanKey);
        } else if (alchemyKey && alchemyKey !== 'your_api_key_here' && alchemyKey !== '') {
          console.log(`   Using Alchemy API for Ethereum (fallback)`);
          return new AlchemyClient(alchemyKey, 'ethereum');
        } else {
          console.warn(`⚠️  No API key configured for Ethereum. Skipping...`);
          return null;
        }
      }

      case 'bitcoin': {
        // Bitcoin only supported via Alchemy
        const apiKey = apiKeys.alchemy;
        if (!apiKey || apiKey === 'your_api_key_here' || apiKey === '') {
          console.warn(`⚠️  Alchemy API key not configured for Bitcoin. Skipping...`);
          return null;
        }
        console.log(`   Using Alchemy API for Bitcoin`);
        return new AlchemyClient(apiKey, 'bitcoin');
      }

      case 'bsc': {
        const apiKey = apiKeys.bsc;
        if (!apiKey || apiKey === 'your_api_key_here' || apiKey === '') {
          console.warn(`⚠️  API key not configured for BSC. Skipping...`);
          return null;
        }
        console.log(`   Using Etherscan v2 API for BSC`);
        return new BSCScanClient(apiKey);
      }

      case 'polygon': {
        const apiKey = apiKeys.polygon;
        if (!apiKey || apiKey === 'your_api_key_here' || apiKey === '') {
          console.warn(`⚠️  API key not configured for Polygon. Skipping...`);
          return null;
        }
        console.log(`   Using Etherscan v2 API for Polygon`);
        return new PolygonScanClient(apiKey);
      }

      case 'avalanche': {
        const apiKey = apiKeys.avalanche;
        if (!apiKey || apiKey === 'your_api_key_here' || apiKey === '') {
          console.warn(`⚠️  API key not configured for Avalanche. Skipping...`);
          return null;
        }
        console.log(`   Using Etherscan v2 API for Avalanche`);
        return new SnowtraceClient(apiKey);
      }

      case 'arbitrum': {
        const apiKey = apiKeys.arbitrum;
        if (!apiKey || apiKey === 'your_api_key_here' || apiKey === '') {
          console.warn(`⚠️  API key not configured for Arbitrum. Skipping...`);
          return null;
        }
        console.log(`   Using Etherscan v2 API for Arbitrum`);
        return new ArbiscanClient(apiKey);
      }

      case 'optimism': {
        const apiKey = apiKeys.optimism;
        if (!apiKey || apiKey === 'your_api_key_here' || apiKey === '') {
          console.warn(`⚠️  API key not configured for Optimism. Skipping...`);
          return null;
        }
        console.log(`   Using Etherscan v2 API for Optimism`);
        return new OptimismEtherscanClient(apiKey);
      }

      case 'base': {
        const apiKey = apiKeys.base;
        if (!apiKey || apiKey === 'your_api_key_here' || apiKey === '') {
          console.warn(`⚠️  API key not configured for Base. Skipping...`);
          return null;
        }
        console.log(`   Using Etherscan v2 API for Base`);
        return new BasescanClient(apiKey);
      }

      case 'tron': {
        // Prefer Trongrid (official, supports TRC20), fallback to Tronscan
        const trongridKey = apiKeys.trongrid;
        const tronscanKey = apiKeys.tronscan;

        if (trongridKey && trongridKey !== 'your_api_key_here' && trongridKey !== '') {
          console.log(`   Using Trongrid API for Tron (TRX + TRC20)`);
          return new TrongridClient(trongridKey);
        } else if (tronscanKey && tronscanKey !== 'your_api_key_here' && tronscanKey !== '') {
          console.log(`   Using Tronscan API for Tron`);
          return new TronscanClient(tronscanKey);
        } else {
          console.warn(`⚠️  No API key configured for Tron. Skipping...`);
          return null;
        }
      }

      default:
        console.warn(`Unsupported blockchain: ${blockchain}`);
        return null;
    }
  }
}
