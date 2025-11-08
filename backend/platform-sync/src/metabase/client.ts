/**
 * Metabase API Client
 * Handles all communication with Metabase API
 */

import axios, { AxiosInstance, AxiosError } from 'axios';
import { MetabaseConfigManager } from './config';
import {
  MetabaseCardResponse,
  MetabaseError,
  ExecuteCardRequest,
  ExecuteSQLRequest,
} from './types';

export class MetabaseAPIClient {
  private axiosInstance: AxiosInstance;
  private config: MetabaseConfigManager;

  constructor(config: MetabaseConfigManager) {
    this.config = config;
    this.axiosInstance = this.createAxiosInstance();
  }

  /**
   * Create configured Axios instance
   */
  private createAxiosInstance(): AxiosInstance {
    const instance = axios.create({
      baseURL: this.config.baseUrl,
      timeout: this.config.timeout,
      headers: {
        'Content-Type': 'application/json',
        'X-API-KEY': this.config.apiKey,
      },
    });

    // Request interceptor for logging
    instance.interceptors.request.use(
      (config) => {
        console.log(`[Metabase] API Request: ${config.method?.toUpperCase()} ${config.url}`);
        return config;
      },
      (error) => {
        console.error('[Metabase] Request error:', error.message);
        return Promise.reject(error);
      }
    );

    // Response interceptor for logging
    instance.interceptors.response.use(
      (response) => {
        console.log(`[Metabase] API Response: ${response.status} ${response.config.url}`);
        return response;
      },
      (error) => {
        console.error('[Metabase] Response error:', error.message);
        return Promise.reject(error);
      }
    );

    return instance;
  }

  /**
   * Execute a Metabase card (query) and get results
   */
  async executeCard(
    cardId: number,
    parameters?: Record<string, any>
  ): Promise<MetabaseCardResponse> {
    try {
      console.log(`[Metabase] Executing card ${cardId}...`);

      const url = `/api/card/${cardId}/query/json`;
      const response = await this.axiosInstance.post(url, parameters || {});

      console.log(`[Metabase] Card executed successfully. Row count: ${response.data.length || 0}`);

      // Transform the response to match our interface
      return {
        data: {
          rows: response.data,
          cols: [], // Metabase JSON endpoint returns rows directly
        },
        status: 'completed',
        row_count: response.data.length || 0,
      };
    } catch (error) {
      throw this.handleError(error);
    }
  }

  /**
   * Execute card with retry logic
   */
  async executeCardWithRetry(
    cardId: number,
    parameters?: Record<string, any>
  ): Promise<MetabaseCardResponse> {
    let lastError: Error | undefined;
    const maxAttempts = this.config.retryAttempts;
    const retryDelay = this.config.retryDelay;

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        console.log(`[Metabase] Attempt ${attempt}/${maxAttempts} to execute card ${cardId}`);
        return await this.executeCard(cardId, parameters);
      } catch (error) {
        lastError = error as Error;
        console.error(`[Metabase] Attempt ${attempt} failed:`, lastError.message);

        if (attempt < maxAttempts) {
          const backoffDelay = retryDelay * Math.pow(2, attempt - 1); // Exponential backoff
          console.log(`[Metabase] Retrying in ${backoffDelay}ms...`);
          await this.sleep(backoffDelay);
        }
      }
    }

    throw new Error(
      `Failed to execute Metabase card after ${maxAttempts} attempts: ${lastError?.message}`
    );
  }

  /**
   * Get card metadata (for validation/testing)
   */
  async getCardMetadata(cardId: number): Promise<any> {
    try {
      console.log(`[Metabase] Fetching metadata for card ${cardId}...`);
      const response = await this.axiosInstance.get(`/api/card/${cardId}`);
      return response.data;
    } catch (error) {
      throw this.handleError(error);
    }
  }

  /**
   * Test connection to Metabase
   */
  async testConnection(): Promise<boolean> {
    try {
      console.log('[Metabase] Testing connection...');

      // Try to get current user info (requires valid API key)
      const response = await this.axiosInstance.get('/api/user/current');

      if (response.status === 200) {
        console.log('[Metabase] ✅ Connection successful');
        return true;
      }

      return false;
    } catch (error) {
      console.error('[Metabase] ❌ Connection failed:', (error as Error).message);
      return false;
    }
  }

  /**
   * Execute card with timestamp filter for incremental sync
   */
  async executeCardIncremental(
    cardId: number,
    lastSyncTimestamp?: Date
  ): Promise<MetabaseCardResponse> {
    const parameters: Record<string, any> = {};

    if (lastSyncTimestamp) {
      // Add timestamp filter parameter
      // The exact parameter name may vary depending on how the Metabase card is configured
      parameters.since_timestamp = lastSyncTimestamp.toISOString();
      console.log(`[Metabase] Fetching transactions since ${lastSyncTimestamp.toISOString()}`);
    } else {
      console.log('[Metabase] Fetching all transactions (full sync)');
    }

    return await this.executeCardWithRetry(cardId, parameters);
  }

  /**
   * Handle API errors
   */
  private handleError(error: unknown): MetabaseError {
    if (axios.isAxiosError(error)) {
      const axiosError = error as AxiosError;

      if (axiosError.response) {
        // Server responded with error status
        return {
          status: axiosError.response.status,
          message: axiosError.response.statusText,
          details: axiosError.response.data,
        };
      } else if (axiosError.request) {
        // Request made but no response received
        return {
          status: 0,
          message: 'No response received from Metabase server',
          details: axiosError.message,
        };
      }
    }

    // Other errors
    return {
      status: 500,
      message: 'Unknown error occurred',
      details: error instanceof Error ? error.message : String(error),
    };
  }

  /**
   * Helper function to sleep
   */
  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * Hardcoded SQL queries for security (read-only SELECT statements)
   */
  private readonly SQL_QUERIES = {
    deposit: `
      SELECT
        transaction_id,
        wallet_id,
        amount,
        currency,
        status,
        created_at,
        external_id,
        user_id,
        meta
      FROM bi_payment.deposit
      WHERE created_at > {last_sync}
      ORDER BY created_at ASC
    `,
    withdrawal: `
      SELECT
        transaction_id,
        wallet_id,
        amount,
        currency,
        status,
        created_at,
        external_id,
        user_id,
        meta
      FROM bi_payment.withdrawal
      WHERE created_at > {last_sync}
      ORDER BY created_at ASC
    `,
  };

  /**
   * Execute SQL query via Metabase API (SQL mode)
   * Uses hardcoded, validated SELECT queries only
   */
  async executeSQL(
    queryType: 'deposit' | 'withdrawal',
    lastSyncTimestamp?: Date
  ): Promise<MetabaseCardResponse> {
    console.log(`[Metabase SQL] Executing ${queryType} query...`);

    // Get hardcoded query
    const baseQuery = this.SQL_QUERIES[queryType];

    // Replace timestamp placeholder
    const timestampValue = lastSyncTimestamp
      ? lastSyncTimestamp.toISOString()
      : '1970-01-01T00:00:00Z';

    const query = baseQuery.replace('{last_sync}', `'${timestampValue}'`);

    // Security validation
    this.validateQuery(query);

    // Build request payload
    const request: ExecuteSQLRequest = {
      database: this.config.databaseId,
      type: 'native',
      native: {
        query: query.trim(),
      },
    };

    try {
      const response = await this.axiosInstance.post('/api/dataset', request);

      console.log(`[Metabase SQL] Query executed successfully. Row count: ${response.data.data.rows.length}`);

      return response.data;
    } catch (error) {
      const metabaseError = this.handleError(error);
      console.error('[Metabase SQL] Query execution failed:', metabaseError.message);
      throw new Error(`Metabase SQL execution failed: ${metabaseError.message}`);
    }
  }

  /**
   * Validate SQL query for security
   * Only allows SELECT statements, blocks destructive operations
   */
  private validateQuery(query: string): void {
    const upperQuery = query.trim().toUpperCase();

    // Must start with SELECT
    if (!upperQuery.startsWith('SELECT')) {
      throw new Error('Security violation: Only SELECT queries are allowed');
    }

    // Block dangerous keywords using word boundaries
    const forbiddenKeywords = [
      '\\bDROP\\b',
      '\\bDELETE\\b',
      '\\bUPDATE\\b',
      '\\bINSERT\\b',
      '\\bTRUNCATE\\b',
      '\\bALTER\\b',
      '\\bCREATE\\b',
      '\\bGRANT\\b',
      '\\bREVOKE\\b',
      '\\bEXEC\\b',
      '\\bEXECUTE\\b',
    ];

    for (const pattern of forbiddenKeywords) {
      const regex = new RegExp(pattern);
      if (regex.test(upperQuery)) {
        throw new Error(`Security violation: Forbidden keyword detected: ${pattern.replace(/\\\\b/g, '')}`);
      }
    }

    // Block SQL comments
    if (upperQuery.includes('--') || upperQuery.includes('/*') || upperQuery.includes('*/')) {
      throw new Error('Security violation: SQL comments are not allowed');
    }

    console.log('[Metabase SQL] Query validation passed');
  }

  /**
   * Execute SQL with incremental sync support
   */
  async executeSQLIncremental(
    queryType: 'deposit' | 'withdrawal',
    lastSyncTimestamp?: Date
  ): Promise<MetabaseCardResponse> {
    return await this.executeSQL(queryType, lastSyncTimestamp);
  }

  /**
   * Get client configuration summary
   */
  public getConfigSummary(): Record<string, any> {
    return this.config.getConfigSummary();
  }
}
