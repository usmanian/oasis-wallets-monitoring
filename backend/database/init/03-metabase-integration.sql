-- =====================================================
-- METABASE INTEGRATION - DATABASE SCHEMA
-- =====================================================
-- Migration script for Metabase integration
-- Adds necessary tables and columns for syncing data from Metabase

-- =====================================================
-- ALTER TABLE: casino_transactions
-- Add Metabase-specific columns
-- =====================================================

-- Add transaction_id column for unique transaction identifier from Metabase
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'casino_transactions' AND column_name = 'transaction_id'
    ) THEN
        ALTER TABLE casino_transactions ADD COLUMN transaction_id VARCHAR(255) UNIQUE;
        CREATE INDEX idx_casino_tx_transaction_id ON casino_transactions(transaction_id);
    END IF;
END $$;

-- Add platform_reference for casino platform reference ID
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'casino_transactions' AND column_name = 'platform_reference'
    ) THEN
        ALTER TABLE casino_transactions ADD COLUMN platform_reference VARCHAR(255);
        CREATE INDEX idx_casino_tx_platform_reference ON casino_transactions(platform_reference);
    END IF;
END $$;

-- Add user_id for casino user ID
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'casino_transactions' AND column_name = 'user_id'
    ) THEN
        ALTER TABLE casino_transactions ADD COLUMN user_id VARCHAR(255);
        CREATE INDEX idx_casino_tx_user_id ON casino_transactions(user_id);
    END IF;
END $$;

-- Add session_id for tracking user sessions
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'casino_transactions' AND column_name = 'session_id'
    ) THEN
        ALTER TABLE casino_transactions ADD COLUMN session_id VARCHAR(255);
    END IF;
END $$;

-- Add ip_address for tracking IP addresses
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'casino_transactions' AND column_name = 'ip_address'
    ) THEN
        ALTER TABLE casino_transactions ADD COLUMN ip_address INET;
        CREATE INDEX idx_casino_tx_ip_address ON casino_transactions(ip_address);
    END IF;
END $$;

-- Add synced_at timestamp for tracking when the record was synced from Metabase
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'casino_transactions' AND column_name = 'synced_at'
    ) THEN
        ALTER TABLE casino_transactions ADD COLUMN synced_at TIMESTAMP WITH TIME ZONE;
        CREATE INDEX idx_casino_tx_synced_at ON casino_transactions(synced_at);
    END IF;
END $$;

-- Add timestamp column (separate from created_at, represents the actual transaction time)
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'casino_transactions' AND column_name = 'timestamp'
    ) THEN
        ALTER TABLE casino_transactions ADD COLUMN timestamp TIMESTAMP WITH TIME ZONE;
        CREATE INDEX idx_casino_tx_timestamp ON casino_transactions(timestamp);
    END IF;
END $$;

-- Update source column if needed to track 'metabase' as a source
-- The existing 'source' column will be used

-- =====================================================
-- TABLE: metabase_sync_status
-- Track sync operations from Metabase
-- =====================================================

CREATE TABLE IF NOT EXISTS metabase_sync_status (
    id SERIAL PRIMARY KEY,
    sync_started_at TIMESTAMP WITH TIME ZONE NOT NULL,
    sync_completed_at TIMESTAMP WITH TIME ZONE,
    status VARCHAR(20) NOT NULL CHECK (status IN ('running', 'completed', 'failed')),
    records_fetched INTEGER DEFAULT 0,
    records_inserted INTEGER DEFAULT 0,
    records_updated INTEGER DEFAULT 0,
    records_failed INTEGER DEFAULT 0,
    last_synced_timestamp TIMESTAMP WITH TIME ZONE,
    error_message TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_metabase_sync_status_status ON metabase_sync_status(status);
CREATE INDEX IF NOT EXISTS idx_metabase_sync_status_started_at ON metabase_sync_status(sync_started_at);
CREATE INDEX IF NOT EXISTS idx_metabase_sync_status_completed_at ON metabase_sync_status(sync_completed_at);

-- =====================================================
-- TABLE: metabase_sync_errors
-- Track errors during Metabase sync operations
-- =====================================================

CREATE TABLE IF NOT EXISTS metabase_sync_errors (
    id SERIAL PRIMARY KEY,
    sync_status_id INTEGER REFERENCES metabase_sync_status(id) ON DELETE CASCADE,
    transaction_id VARCHAR(255),
    error_type VARCHAR(100) NOT NULL,
    error_message TEXT NOT NULL,
    error_details JSONB,
    occurred_at TIMESTAMP WITH TIME ZONE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_metabase_sync_errors_sync_status_id ON metabase_sync_errors(sync_status_id);
CREATE INDEX IF NOT EXISTS idx_metabase_sync_errors_transaction_id ON metabase_sync_errors(transaction_id);
CREATE INDEX IF NOT EXISTS idx_metabase_sync_errors_error_type ON metabase_sync_errors(error_type);
CREATE INDEX IF NOT EXISTS idx_metabase_sync_errors_occurred_at ON metabase_sync_errors(occurred_at);

-- =====================================================
-- VIEWS
-- =====================================================

-- View for recent sync operations
CREATE OR REPLACE VIEW metabase_recent_syncs AS
SELECT
    id,
    sync_started_at,
    sync_completed_at,
    status,
    records_fetched,
    records_inserted,
    records_updated,
    records_failed,
    EXTRACT(EPOCH FROM (sync_completed_at - sync_started_at)) AS duration_seconds,
    error_message
FROM metabase_sync_status
ORDER BY sync_started_at DESC
LIMIT 100;

-- View for Metabase-sourced transactions
CREATE OR REPLACE VIEW metabase_transactions AS
SELECT
    id,
    transaction_id,
    wallet_address,
    transaction_type,
    amount,
    currency,
    status,
    timestamp,
    platform_reference,
    user_id,
    session_id,
    ip_address,
    metadata,
    synced_at,
    created_at
FROM casino_transactions
WHERE source = 'metabase'
ORDER BY timestamp DESC;

-- =====================================================
-- FUNCTIONS
-- =====================================================

-- Function to get sync statistics
CREATE OR REPLACE FUNCTION get_metabase_sync_stats()
RETURNS TABLE (
    total_syncs BIGINT,
    successful_syncs BIGINT,
    failed_syncs BIGINT,
    total_records_fetched BIGINT,
    total_records_inserted BIGINT,
    total_records_updated BIGINT,
    total_records_failed BIGINT,
    last_sync_time TIMESTAMP WITH TIME ZONE,
    avg_sync_duration_seconds NUMERIC
) AS $$
BEGIN
    RETURN QUERY
    SELECT
        COUNT(*)::BIGINT as total_syncs,
        SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END)::BIGINT as successful_syncs,
        SUM(CASE WHEN status = 'failed' THEN 1 ELSE 0 END)::BIGINT as failed_syncs,
        SUM(records_fetched)::BIGINT as total_records_fetched,
        SUM(records_inserted)::BIGINT as total_records_inserted,
        SUM(records_updated)::BIGINT as total_records_updated,
        SUM(records_failed)::BIGINT as total_records_failed,
        MAX(sync_completed_at) as last_sync_time,
        AVG(EXTRACT(EPOCH FROM (sync_completed_at - sync_started_at)))::NUMERIC as avg_sync_duration_seconds
    FROM metabase_sync_status
    WHERE status IN ('completed', 'failed');
END;
$$ LANGUAGE plpgsql;

-- =====================================================
-- COMMENTS
-- =====================================================

COMMENT ON TABLE metabase_sync_status IS 'Tracks Metabase synchronization operations';
COMMENT ON TABLE metabase_sync_errors IS 'Tracks errors during Metabase synchronization';
COMMENT ON COLUMN casino_transactions.transaction_id IS 'Unique transaction ID from Metabase/Casino platform';
COMMENT ON COLUMN casino_transactions.synced_at IS 'Timestamp when this record was synced from Metabase';
COMMENT ON COLUMN casino_transactions.timestamp IS 'Actual transaction timestamp from the platform';

-- =====================================================
-- GRANTS (if needed for specific roles)
-- =====================================================

-- Grant permissions to application role (if exists)
-- GRANT SELECT, INSERT, UPDATE ON metabase_sync_status TO app_user;
-- GRANT SELECT, INSERT ON metabase_sync_errors TO app_user;
-- GRANT SELECT, INSERT, UPDATE ON casino_transactions TO app_user;

COMMIT;
