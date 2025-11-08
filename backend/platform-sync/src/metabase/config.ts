/**
 * Metabase Configuration Management
 * Handles environment variables and configuration for Metabase integration
 */

import { MetabaseConfig, ColumnMapping } from './types';

export class MetabaseConfigManager {
  private config: MetabaseConfig;
  private columnMapping: ColumnMapping;

  constructor() {
    this.config = this.loadConfig();
    this.columnMapping = this.loadColumnMapping();
    this.validateConfig();
  }

  /**
   * Load configuration from environment variables
   */
  private loadConfig(): MetabaseConfig {
    const depositCardId = process.env.METABASE_DEPOSIT_CARD_ID
      ? parseInt(process.env.METABASE_DEPOSIT_CARD_ID, 10)
      : undefined;

    const withdrawalCardId = process.env.METABASE_WITHDRAWAL_CARD_ID
      ? parseInt(process.env.METABASE_WITHDRAWAL_CARD_ID, 10)
      : undefined;

    // Legacy single card support (deprecated)
    const legacyCardId = process.env.METABASE_CARD_ID
      ? parseInt(process.env.METABASE_CARD_ID, 10)
      : undefined;

    // Mode selection: 'card' or 'sql'
    const mode = (process.env.METABASE_MODE || 'card') as 'card' | 'sql';

    return {
      baseUrl: process.env.METABASE_BASE_URL || '',
      apiKey: process.env.METABASE_API_KEY || '',
      mode,
      cardId: legacyCardId,
      depositCardId,
      withdrawalCardId,
      databaseId: parseInt(process.env.METABASE_DATABASE_ID || '2', 10), // ClickHouse database ID
      pollInterval: parseInt(process.env.METABASE_POLL_INTERVAL || '300000', 10), // 5 minutes default
      timeout: parseInt(process.env.METABASE_TIMEOUT || '30000', 10), // 30 seconds default
      retryAttempts: parseInt(process.env.METABASE_RETRY_ATTEMPTS || '3', 10),
      retryDelay: parseInt(process.env.METABASE_RETRY_DELAY || '5000', 10), // 5 seconds default
    };
  }

  /**
   * Load column mapping configuration
   * Maps Metabase column names to our database schema
   */
  private loadColumnMapping(): ColumnMapping {
    return {
      transaction_id: process.env.METABASE_COL_TRANSACTION_ID || 'transaction_id',
      wallet_address: process.env.METABASE_COL_WALLET_ADDRESS || 'wallet_address',
      amount: process.env.METABASE_COL_AMOUNT || 'amount',
      currency: process.env.METABASE_COL_CURRENCY || 'currency',
      status: process.env.METABASE_COL_STATUS || 'status',
      timestamp: process.env.METABASE_COL_TIMESTAMP || 'timestamp',
      platform_reference: process.env.METABASE_COL_PLATFORM_REFERENCE || 'platform_reference',
      user_id: process.env.METABASE_COL_USER_ID || 'user_id',
      session_id: process.env.METABASE_COL_SESSION_ID || 'session_id',
      ip_address: process.env.METABASE_COL_IP_ADDRESS || 'ip_address',
      metadata: process.env.METABASE_COL_METADATA || 'metadata',
      // Note: transaction_type is auto-determined based on which card data comes from
    };
  }

  /**
   * Validate configuration
   */
  private validateConfig(): void {
    const errors: string[] = [];

    if (!this.config.baseUrl) {
      errors.push('METABASE_BASE_URL is required');
    }

    if (!this.config.apiKey) {
      errors.push('METABASE_API_KEY is required');
    }

    // Mode validation
    if (!['card', 'sql'].includes(this.config.mode)) {
      errors.push('METABASE_MODE must be either "card" or "sql"');
    }

    // Card mode requires Card IDs
    if (this.config.mode === 'card') {
      const hasDualCards = this.config.depositCardId && this.config.withdrawalCardId;
      const hasLegacyCard = this.config.cardId && this.config.cardId !== 0;

      if (!hasDualCards && !hasLegacyCard) {
        errors.push('Card mode requires either (METABASE_DEPOSIT_CARD_ID and METABASE_WITHDRAWAL_CARD_ID) OR METABASE_CARD_ID');
      }
    }

    // SQL mode requires database ID
    if (this.config.mode === 'sql') {
      if (!this.config.databaseId) {
        errors.push('SQL mode requires METABASE_DATABASE_ID');
      }
    }

    if (this.config.pollInterval < 60000) {
      errors.push('METABASE_POLL_INTERVAL must be at least 60000ms (1 minute)');
    }

    if (errors.length > 0) {
      throw new Error(`Metabase configuration errors:\n${errors.join('\n')}`);
    }
  }

  /**
   * Get full configuration
   */
  public getConfig(): MetabaseConfig {
    return { ...this.config };
  }

  /**
   * Get column mapping
   */
  public getColumnMapping(): ColumnMapping {
    return { ...this.columnMapping };
  }

  /**
   * Get specific config value
   */
  public get baseUrl(): string {
    return this.config.baseUrl;
  }

  public get apiKey(): string {
    return this.config.apiKey;
  }

  public get cardId(): number | undefined {
    return this.config.cardId;
  }

  public get depositCardId(): number | undefined {
    return this.config.depositCardId;
  }

  public get withdrawalCardId(): number | undefined {
    return this.config.withdrawalCardId;
  }

  public get mode(): 'card' | 'sql' {
    return this.config.mode;
  }

  public get databaseId(): number {
    return this.config.databaseId;
  }

  public get pollInterval(): number {
    return this.config.pollInterval;
  }

  public get timeout(): number {
    return this.config.timeout;
  }

  public get retryAttempts(): number {
    return this.config.retryAttempts;
  }

  public get retryDelay(): number {
    return this.config.retryDelay;
  }

  /**
   * Check if configuration is valid (for testing/dry-run purposes)
   */
  public isValid(): boolean {
    try {
      this.validateConfig();
      return true;
    } catch (error) {
      return false;
    }
  }

  /**
   * Get configuration summary (for logging, without sensitive data)
   */
  public getConfigSummary(): Record<string, any> {
    return {
      baseUrl: this.config.baseUrl,
      mode: this.config.mode,
      cardId: this.config.cardId || 'not configured (using dual-card mode)',
      depositCardId: this.config.depositCardId || 'not configured',
      withdrawalCardId: this.config.withdrawalCardId || 'not configured',
      databaseId: this.config.databaseId,
      pollInterval: this.config.pollInterval,
      timeout: this.config.timeout,
      retryAttempts: this.config.retryAttempts,
      retryDelay: this.config.retryDelay,
      apiKeyConfigured: !!this.config.apiKey,
    };
  }

  /**
   * Check if using dual-card mode
   */
  public isDualCardMode(): boolean {
    return !!(this.config.depositCardId && this.config.withdrawalCardId);
  }
}
