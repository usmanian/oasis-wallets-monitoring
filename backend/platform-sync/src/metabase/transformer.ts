/**
 * Data Transformer
 * Transforms Metabase data to our database schema
 */

import { MetabaseConfigManager } from './config';
import {
  MetabaseCardResponse,
  MetabaseTransaction,
  CasinoTransaction,
  ColumnMapping,
} from './types';

export class MetabaseDataTransformer {
  private config: MetabaseConfigManager;
  private columnMapping: ColumnMapping;

  constructor(config: MetabaseConfigManager) {
    this.config = config;
    this.columnMapping = config.getColumnMapping();
  }

  /**
   * Transform Metabase response to CasinoTransaction array
   * @param response - Metabase API response
   * @param transactionType - Optional transaction type to override (for dual-card mode)
   */
  transform(response: MetabaseCardResponse, transactionType?: 'deposit' | 'withdrawal'): CasinoTransaction[] {
    const { rows } = response.data;

    if (!rows || rows.length === 0) {
      console.log('[Transformer] No data to transform');
      return [];
    }

    console.log(`[Transformer] Transforming ${rows.length} records...`);
    if (transactionType) {
      console.log(`[Transformer] Auto-tagging as: ${transactionType}`);
    }

    const transactions: CasinoTransaction[] = [];
    const errors: Array<{ index: number; error: string; row: any }> = [];

    for (let i = 0; i < rows.length; i++) {
      try {
        const row = rows[i];
        const transaction = this.transformRow(row, transactionType);
        transactions.push(transaction);
      } catch (error) {
        errors.push({
          index: i,
          error: error instanceof Error ? error.message : String(error),
          row: rows[i],
        });
      }
    }

    if (errors.length > 0) {
      console.warn(`[Transformer] Failed to transform ${errors.length} records:`, errors);
    }

    console.log(`[Transformer] Successfully transformed ${transactions.length} records`);

    return transactions;
  }

  /**
   * Transform a single row to CasinoTransaction
   * @param row - Metabase row data
   * @param overrideTransactionType - Optional transaction type to override field lookup
   */
  private transformRow(row: any, overrideTransactionType?: 'deposit' | 'withdrawal'): CasinoTransaction {
    // If row is an array (column-based format)
    if (Array.isArray(row)) {
      throw new Error('Array-based rows not yet supported. Use JSON format.');
    }

    // If row is an object (JSON format)
    const transaction: CasinoTransaction = {
      transaction_id: this.getFieldValue(row, this.columnMapping.transaction_id, true),
      wallet_address: this.getFieldValue(row, this.columnMapping.wallet_address, true),
      amount: this.transformAmount(row),
      currency: this.getFieldValue(row, this.columnMapping.currency, true),
      transaction_type: overrideTransactionType || this.transformTransactionType(row),
      status: this.transformStatus(row),
      timestamp: this.transformTimestamp(row),
      platform_reference: this.columnMapping.platform_reference ? this.getFieldValue(row, this.columnMapping.platform_reference, false) : undefined,
      user_id: this.columnMapping.user_id ? this.getFieldValue(row, this.columnMapping.user_id, false) : undefined,
      session_id: this.columnMapping.session_id ? this.getFieldValue(row, this.columnMapping.session_id, false) : undefined,
      ip_address: this.columnMapping.ip_address ? this.getFieldValue(row, this.columnMapping.ip_address, false) : undefined,
      metadata: this.transformMetadata(row),
      source: 'metabase',
      synced_at: new Date(),
    };

    return transaction;
  }

  /**
   * Get field value from row using column mapping
   */
  private getFieldValue(row: any, fieldName: string, required: boolean): any {
    const value = row[fieldName];

    if (required && (value === null || value === undefined)) {
      throw new Error(`Required field '${fieldName}' is missing or null`);
    }

    return value || undefined;
  }

  /**
   * Transform amount to decimal string
   */
  private transformAmount(row: any): string {
    const amount = this.getFieldValue(row, this.columnMapping.amount, true);

    if (typeof amount === 'number') {
      return amount.toFixed(8); // 8 decimal places for crypto precision
    }

    if (typeof amount === 'string') {
      const parsed = parseFloat(amount);
      if (isNaN(parsed)) {
        throw new Error(`Invalid amount value: ${amount}`);
      }
      return parsed.toFixed(8);
    }

    throw new Error(`Invalid amount type: ${typeof amount}`);
  }

  /**
   * Transform transaction type (legacy single-card mode only)
   * In dual-card mode, transaction_type is passed as override parameter
   */
  private transformTransactionType(row: any): 'deposit' | 'withdrawal' {
    // Note: transaction_type column mapping is removed in dual-card mode
    // If you're using legacy single-card mode, this will throw an error
    // recommending you to configure METABASE_COL_TRANSACTION_TYPE or switch to dual-card mode
    throw new Error(
      'Transaction type column not configured. ' +
      'You are using dual-card mode where transaction_type is auto-determined. ' +
      'This error should not occur. Please check your configuration.'
    );
  }

  /**
   * Transform status
   */
  private transformStatus(row: any): 'completed' | 'pending' | 'failed' {
    const status = this.getFieldValue(row, this.columnMapping.status, true);
    const normalizedStatus = String(status).toLowerCase().trim();

    if (normalizedStatus === 'completed' || normalizedStatus === 'complete' || normalizedStatus === 'success') {
      return 'completed';
    }

    if (normalizedStatus === 'pending' || normalizedStatus === 'processing') {
      return 'pending';
    }

    if (normalizedStatus === 'failed' || normalizedStatus === 'failure' || normalizedStatus === 'error') {
      return 'failed';
    }

    throw new Error(`Invalid status: ${status}`);
  }

  /**
   * Transform timestamp
   */
  private transformTimestamp(row: any): Date {
    const timestamp = this.getFieldValue(row, this.columnMapping.timestamp, true);

    if (timestamp instanceof Date) {
      return timestamp;
    }

    if (typeof timestamp === 'string' || typeof timestamp === 'number') {
      const date = new Date(timestamp);
      if (isNaN(date.getTime())) {
        throw new Error(`Invalid timestamp: ${timestamp}`);
      }
      return date;
    }

    throw new Error(`Invalid timestamp type: ${typeof timestamp}`);
  }

  /**
   * Transform metadata
   */
  private transformMetadata(row: any): any {
    const metadataField = this.columnMapping.metadata;

    if (!metadataField) {
      return null;
    }

    const metadata = row[metadataField];

    if (!metadata) {
      return null;
    }

    // If metadata is a string, try to parse as JSON
    if (typeof metadata === 'string') {
      try {
        return JSON.parse(metadata);
      } catch (error) {
        console.warn('[Transformer] Failed to parse metadata as JSON:', metadata);
        return { raw: metadata };
      }
    }

    // If metadata is already an object, return as is
    if (typeof metadata === 'object') {
      return metadata;
    }

    return { raw: String(metadata) };
  }

  /**
   * Validate transaction data
   */
  validateTransaction(transaction: CasinoTransaction): { valid: boolean; errors: string[] } {
    const errors: string[] = [];

    // Validate required fields
    if (!transaction.transaction_id) {
      errors.push('transaction_id is required');
    }

    if (!transaction.wallet_address) {
      errors.push('wallet_address is required');
    }

    if (!transaction.amount || parseFloat(transaction.amount) <= 0) {
      errors.push('amount must be greater than 0');
    }

    if (!transaction.currency) {
      errors.push('currency is required');
    }

    if (!['deposit', 'withdrawal'].includes(transaction.transaction_type)) {
      errors.push('transaction_type must be deposit or withdrawal');
    }

    if (!['completed', 'pending', 'failed'].includes(transaction.status)) {
      errors.push('status must be completed, pending, or failed');
    }

    if (!transaction.timestamp || isNaN(transaction.timestamp.getTime())) {
      errors.push('timestamp must be a valid date');
    }

    return {
      valid: errors.length === 0,
      errors,
    };
  }

  /**
   * Transform and validate batch
   * @param response - Metabase API response
   * @param transactionType - Optional transaction type to override (for dual-card mode)
   */
  transformAndValidate(response: MetabaseCardResponse, transactionType?: 'deposit' | 'withdrawal'): {
    valid: CasinoTransaction[];
    invalid: Array<{ transaction: CasinoTransaction; errors: string[] }>;
  } {
    const transactions = this.transform(response, transactionType);
    const valid: CasinoTransaction[] = [];
    const invalid: Array<{ transaction: CasinoTransaction; errors: string[] }> = [];

    for (const transaction of transactions) {
      const validation = this.validateTransaction(transaction);

      if (validation.valid) {
        valid.push(transaction);
      } else {
        invalid.push({ transaction, errors: validation.errors });
      }
    }

    console.log(`[Transformer] Validation complete: ${valid.length} valid, ${invalid.length} invalid`);

    return { valid, invalid };
  }
}
