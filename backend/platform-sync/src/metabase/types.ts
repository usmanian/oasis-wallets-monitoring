/**
 * Metabase Integration Types and Interfaces
 * Defines all TypeScript interfaces for Metabase API integration
 */

// Metabase Mode
export type MetabaseMode = 'card' | 'sql';

// Metabase Configuration
export interface MetabaseConfig {
  baseUrl: string;
  apiKey: string;
  mode: MetabaseMode; // 'card' for Card-based queries, 'sql' for direct SQL
  cardId?: number; // Legacy single card support (deprecated)
  depositCardId?: number; // Card ID for deposit transactions table
  withdrawalCardId?: number; // Card ID for withdrawal transactions table
  databaseId: number; // ClickHouse database ID in Metabase (usually 2)
  pollInterval: number; // in milliseconds
  timeout: number; // request timeout in ms
  retryAttempts: number;
  retryDelay: number; // in milliseconds
}

// Metabase API Response Types
export interface MetabaseCardResponse {
  data: {
    rows: any[][];
    cols: MetabaseColumn[];
  };
  status: string;
  row_count: number;
}

export interface MetabaseColumn {
  name: string;
  display_name: string;
  base_type: string;
  semantic_type?: string;
  field_ref?: string[];
}

// Raw Transaction from Metabase
export interface MetabaseTransaction {
  transaction_id: string;
  wallet_address: string;
  amount: number;
  currency: string;
  transaction_type: 'deposit' | 'withdrawal';
  status: 'completed' | 'pending' | 'failed';
  timestamp: Date;
  platform_reference?: string;
  user_id?: string;
  session_id?: string;
  ip_address?: string;
  metadata?: Record<string, any>;
}

// Transformed Transaction for Database
export interface CasinoTransaction {
  transaction_id: string;
  wallet_address: string;
  amount: string; // Decimal string for precision
  currency: string;
  transaction_type: 'deposit' | 'withdrawal';
  status: 'completed' | 'pending' | 'failed';
  timestamp: Date;
  platform_reference?: string;
  user_id?: string;
  session_id?: string;
  ip_address?: string;
  metadata?: any; // JSONB in PostgreSQL
  source: 'metabase';
  synced_at: Date;
}

// Sync Status Tracking
export interface MetabaseSyncStatus {
  id?: number;
  sync_started_at: Date;
  sync_completed_at?: Date;
  status: 'running' | 'completed' | 'failed';
  records_fetched: number;
  records_inserted: number;
  records_updated: number;
  records_failed: number;
  last_synced_timestamp?: Date;
  error_message?: string;
  created_at?: Date;
}

// Sync Error Tracking
export interface MetabaseSyncError {
  id?: number;
  sync_status_id: number;
  transaction_id?: string;
  error_type: string;
  error_message: string;
  error_details?: any; // JSONB
  occurred_at: Date;
  created_at?: Date;
}

// Column Mapping Configuration
export interface ColumnMapping {
  transaction_id: string;
  wallet_address: string;
  amount: string;
  currency: string;
  status: string;
  timestamp: string;
  platform_reference?: string;
  user_id?: string;
  session_id?: string;
  ip_address?: string;
  metadata?: string;
  // Note: transaction_type is auto-determined based on which card data comes from
}

// API Request/Response Types
export interface ExecuteCardRequest {
  cardId: number;
  parameters?: Record<string, any>;
}

export interface ExecuteSQLRequest {
  database: number;
  type: 'native';
  native: {
    query: string;
    'template-tags'?: Record<string, any>;
  };
  parameters?: Array<{
    type: string;
    target: Array<string>;
    value: any;
  }>;
}

export interface MetabaseError {
  status: number;
  message: string;
  details?: any;
}

// Sync Options
export interface SyncOptions {
  incrementalSync?: boolean;
  lastSyncTimestamp?: Date;
  batchSize?: number;
  dryRun?: boolean;
}

// Sync Result
export interface SyncResult {
  success: boolean;
  recordsFetched: number;
  recordsInserted: number;
  recordsUpdated: number;
  recordsFailed: number;
  errors: MetabaseSyncError[];
  syncDuration: number; // in milliseconds
  lastSyncedTimestamp?: Date;
}
