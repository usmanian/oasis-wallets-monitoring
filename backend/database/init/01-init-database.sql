-- =====================================================
-- OASIS WALLET MONITORING SYSTEM - DATABASE SCHEMA
-- =====================================================

-- Enable TimescaleDB extension
CREATE EXTENSION IF NOT EXISTS timescaledb CASCADE;
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- =====================================================
-- ENUMS
-- =====================================================

CREATE TYPE transaction_type_enum AS ENUM ('deposit', 'withdrawal');
CREATE TYPE transaction_status_enum AS ENUM ('pending', 'confirmed', 'failed', 'cancelled');
CREATE TYPE reconciliation_status_enum AS ENUM ('pending', 'matched', 'mismatched', 'missing_blockchain', 'missing_casino', 'manual_review');
CREATE TYPE alert_type_enum AS ENUM ('large_deposit', 'large_withdrawal', 'reconciliation_mismatch', 'missing_transaction', 'confirmation_delay', 'suspicious_activity');
CREATE TYPE alert_severity_enum AS ENUM ('low', 'medium', 'high', 'critical');
CREATE TYPE blockchain_enum AS ENUM ('ethereum', 'bitcoin', 'bsc', 'polygon', 'tron', 'avalanche', 'arbitrum', 'optimism', 'base');
CREATE TYPE currency_enum AS ENUM ('BTC', 'ETH', 'BNB', 'USDT', 'USDC', 'MATIC', 'TRX', 'AVAX', 'DAI', 'BUSD');

-- =====================================================
-- TABLE: players
-- =====================================================

CREATE TABLE players (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    player_id VARCHAR(255) UNIQUE NOT NULL,
    username VARCHAR(255),
    email VARCHAR(255),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_players_player_id ON players(player_id);

-- =====================================================
-- TABLE: player_wallets
-- =====================================================

CREATE TABLE player_wallets (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    player_id UUID REFERENCES players(id) ON DELETE CASCADE,
    wallet_address VARCHAR(255) NOT NULL,
    blockchain blockchain_enum NOT NULL,
    currency currency_enum NOT NULL,
    label VARCHAR(255),
    is_active BOOLEAN DEFAULT true,
    last_monitored_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(wallet_address, blockchain, currency)
);

CREATE INDEX idx_player_wallets_player_id ON player_wallets(player_id);
CREATE INDEX idx_player_wallets_wallet_address ON player_wallets(wallet_address);
CREATE INDEX idx_player_wallets_is_active ON player_wallets(is_active);
CREATE INDEX idx_player_wallets_blockchain ON player_wallets(blockchain);

-- =====================================================
-- TABLE: casino_transactions
-- =====================================================

CREATE TABLE casino_transactions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    platform_tx_id VARCHAR(255) UNIQUE,
    player_id UUID REFERENCES players(id) ON DELETE SET NULL,
    wallet_address VARCHAR(255) NOT NULL,
    transaction_type transaction_type_enum NOT NULL,
    amount DECIMAL(24, 8) NOT NULL,
    currency currency_enum NOT NULL,
    blockchain blockchain_enum NOT NULL,
    status transaction_status_enum DEFAULT 'pending',
    platform_created_at TIMESTAMP WITH TIME ZONE,
    platform_updated_at TIMESTAMP WITH TIME ZONE,
    source VARCHAR(50) DEFAULT 'api',
    metadata JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_casino_tx_player_id ON casino_transactions(player_id);
CREATE INDEX idx_casino_tx_wallet_address ON casino_transactions(wallet_address);
CREATE INDEX idx_casino_tx_type ON casino_transactions(transaction_type);
CREATE INDEX idx_casino_tx_status ON casino_transactions(status);
CREATE INDEX idx_casino_tx_created_at ON casino_transactions(created_at);
CREATE INDEX idx_casino_tx_platform_id ON casino_transactions(platform_tx_id);
CREATE INDEX idx_casino_tx_currency ON casino_transactions(currency);

-- Convert to hypertable for time-series data
SELECT create_hypertable('casino_transactions', 'created_at', if_not_exists => TRUE);

-- =====================================================
-- TABLE: blockchain_transactions
-- =====================================================

CREATE TABLE blockchain_transactions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tx_hash VARCHAR(255) NOT NULL,
    wallet_address VARCHAR(255) NOT NULL,
    blockchain blockchain_enum NOT NULL,
    from_address VARCHAR(255),
    to_address VARCHAR(255),
    amount DECIMAL(24, 8) NOT NULL,
    currency currency_enum NOT NULL,
    confirmations INTEGER DEFAULT 0,
    block_number BIGINT,
    block_timestamp TIMESTAMP WITH TIME ZONE,
    gas_used DECIMAL(24, 8),
    gas_price DECIMAL(24, 8),
    transaction_fee DECIMAL(24, 8),
    status transaction_status_enum DEFAULT 'pending',
    is_incoming BOOLEAN,
    metadata JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(tx_hash, blockchain)
);

CREATE INDEX idx_blockchain_tx_hash ON blockchain_transactions(tx_hash);
CREATE INDEX idx_blockchain_tx_wallet_address ON blockchain_transactions(wallet_address);
CREATE INDEX idx_blockchain_tx_blockchain ON blockchain_transactions(blockchain);
CREATE INDEX idx_blockchain_tx_status ON blockchain_transactions(status);
CREATE INDEX idx_blockchain_tx_created_at ON blockchain_transactions(created_at);
CREATE INDEX idx_blockchain_tx_block_timestamp ON blockchain_transactions(block_timestamp);
CREATE INDEX idx_blockchain_tx_currency ON blockchain_transactions(currency);
CREATE INDEX idx_blockchain_tx_is_incoming ON blockchain_transactions(is_incoming);

-- Convert to hypertable
SELECT create_hypertable('blockchain_transactions', 'created_at', if_not_exists => TRUE);

-- =====================================================
-- TABLE: reconciliation_results
-- =====================================================

CREATE TABLE reconciliation_results (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    casino_tx_id UUID REFERENCES casino_transactions(id) ON DELETE CASCADE,
    blockchain_tx_id UUID REFERENCES blockchain_transactions(id) ON DELETE CASCADE,
    status reconciliation_status_enum DEFAULT 'pending',
    match_score DECIMAL(5, 2),
    amount_difference DECIMAL(24, 8),
    time_difference_seconds INTEGER,
    notes TEXT,
    reviewed_by VARCHAR(255),
    reviewed_at TIMESTAMP WITH TIME ZONE,
    auto_matched BOOLEAN DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_reconciliation_casino_tx ON reconciliation_results(casino_tx_id);
CREATE INDEX idx_reconciliation_blockchain_tx ON reconciliation_results(blockchain_tx_id);
CREATE INDEX idx_reconciliation_status ON reconciliation_results(status);
CREATE INDEX idx_reconciliation_created_at ON reconciliation_results(created_at);
CREATE INDEX idx_reconciliation_auto_matched ON reconciliation_results(auto_matched);

-- Convert to hypertable
SELECT create_hypertable('reconciliation_results', 'created_at', if_not_exists => TRUE);

-- =====================================================
-- TABLE: alerts
-- =====================================================

CREATE TABLE alerts (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    alert_type alert_type_enum NOT NULL,
    severity alert_severity_enum DEFAULT 'medium',
    title VARCHAR(500) NOT NULL,
    message TEXT NOT NULL,
    casino_tx_id UUID REFERENCES casino_transactions(id) ON DELETE SET NULL,
    blockchain_tx_id UUID REFERENCES blockchain_transactions(id) ON DELETE SET NULL,
    reconciliation_id UUID REFERENCES reconciliation_results(id) ON DELETE SET NULL,
    metadata JSONB,
    acknowledged BOOLEAN DEFAULT false,
    acknowledged_by VARCHAR(255),
    acknowledged_at TIMESTAMP WITH TIME ZONE,
    resolved BOOLEAN DEFAULT false,
    resolved_by VARCHAR(255),
    resolved_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_alerts_type ON alerts(alert_type);
CREATE INDEX idx_alerts_severity ON alerts(severity);
CREATE INDEX idx_alerts_acknowledged ON alerts(acknowledged);
CREATE INDEX idx_alerts_resolved ON alerts(resolved);
CREATE INDEX idx_alerts_created_at ON alerts(created_at);
CREATE INDEX idx_alerts_casino_tx ON alerts(casino_tx_id);
CREATE INDEX idx_alerts_blockchain_tx ON alerts(blockchain_tx_id);

-- Convert to hypertable
SELECT create_hypertable('alerts', 'created_at', if_not_exists => TRUE);

-- =====================================================
-- TABLE: notification_logs
-- =====================================================

CREATE TABLE notification_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    alert_id UUID REFERENCES alerts(id) ON DELETE CASCADE,
    channel VARCHAR(50) NOT NULL,
    recipient VARCHAR(255),
    sent_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    status VARCHAR(50) DEFAULT 'sent',
    error_message TEXT,
    metadata JSONB
);

CREATE INDEX idx_notification_logs_alert_id ON notification_logs(alert_id);
CREATE INDEX idx_notification_logs_channel ON notification_logs(channel);
CREATE INDEX idx_notification_logs_sent_at ON notification_logs(sent_at);

-- =====================================================
-- TABLE: system_config
-- =====================================================

CREATE TABLE system_config (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    config_key VARCHAR(255) UNIQUE NOT NULL,
    config_value JSONB NOT NULL,
    description TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_system_config_key ON system_config(config_key);

-- =====================================================
-- TABLE: csv_uploads
-- =====================================================

CREATE TABLE csv_uploads (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    filename VARCHAR(500) NOT NULL,
    file_path VARCHAR(1000),
    uploaded_by VARCHAR(255),
    total_records INTEGER DEFAULT 0,
    processed_records INTEGER DEFAULT 0,
    failed_records INTEGER DEFAULT 0,
    status VARCHAR(50) DEFAULT 'pending',
    error_log JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    completed_at TIMESTAMP WITH TIME ZONE
);

CREATE INDEX idx_csv_uploads_status ON csv_uploads(status);
CREATE INDEX idx_csv_uploads_created_at ON csv_uploads(created_at);

-- =====================================================
-- TABLE: audit_logs
-- =====================================================

CREATE TABLE audit_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    entity_type VARCHAR(100) NOT NULL,
    entity_id UUID,
    action VARCHAR(100) NOT NULL,
    user_id VARCHAR(255),
    changes JSONB,
    ip_address INET,
    user_agent TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_audit_logs_entity_type ON audit_logs(entity_type);
CREATE INDEX idx_audit_logs_entity_id ON audit_logs(entity_id);
CREATE INDEX idx_audit_logs_user_id ON audit_logs(user_id);
CREATE INDEX idx_audit_logs_created_at ON audit_logs(created_at);

-- Convert to hypertable
SELECT create_hypertable('audit_logs', 'created_at', if_not_exists => TRUE);

-- =====================================================
-- VIEWS
-- =====================================================

-- View: Unreconciled Casino Transactions
CREATE VIEW unreconciled_casino_transactions AS
SELECT
    ct.*
FROM casino_transactions ct
LEFT JOIN reconciliation_results rr ON ct.id = rr.casino_tx_id
WHERE rr.id IS NULL AND ct.status = 'confirmed';

-- View: Unmatched Blockchain Transactions
CREATE VIEW unmatched_blockchain_transactions AS
SELECT
    bt.*
FROM blockchain_transactions bt
LEFT JOIN reconciliation_results rr ON bt.id = rr.blockchain_tx_id
WHERE rr.id IS NULL AND bt.status = 'confirmed';

-- View: Active Alerts Dashboard
CREATE VIEW active_alerts_dashboard AS
SELECT
    a.id,
    a.alert_type,
    a.severity,
    a.title,
    a.message,
    a.acknowledged,
    a.resolved,
    a.created_at,
    ct.amount AS casino_amount,
    ct.currency AS casino_currency,
    bt.amount AS blockchain_amount,
    bt.tx_hash
FROM alerts a
LEFT JOIN casino_transactions ct ON a.casino_tx_id = ct.id
LEFT JOIN blockchain_transactions bt ON a.blockchain_tx_id = bt.id
WHERE a.resolved = false
ORDER BY a.severity DESC, a.created_at DESC;

-- View: Reconciliation Summary
CREATE VIEW reconciliation_summary AS
SELECT
    DATE(rr.created_at) AS date,
    rr.status,
    COUNT(*) AS count,
    SUM(CASE WHEN ct.transaction_type = 'deposit' THEN 1 ELSE 0 END) AS deposits,
    SUM(CASE WHEN ct.transaction_type = 'withdrawal' THEN 1 ELSE 0 END) AS withdrawals
FROM reconciliation_results rr
LEFT JOIN casino_transactions ct ON rr.casino_tx_id = ct.id
GROUP BY DATE(rr.created_at), rr.status
ORDER BY date DESC, status;

-- =====================================================
-- FUNCTIONS
-- =====================================================

-- Function: Update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Apply triggers for updated_at
CREATE TRIGGER update_players_updated_at BEFORE UPDATE ON players
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_player_wallets_updated_at BEFORE UPDATE ON player_wallets
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_casino_transactions_updated_at BEFORE UPDATE ON casino_transactions
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_blockchain_transactions_updated_at BEFORE UPDATE ON blockchain_transactions
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_reconciliation_results_updated_at BEFORE UPDATE ON reconciliation_results
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_system_config_updated_at BEFORE UPDATE ON system_config
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- =====================================================
-- INITIAL DATA
-- =====================================================

-- Insert default system configuration
INSERT INTO system_config (config_key, config_value, description) VALUES
('reconciliation_time_window_seconds', '3600', 'Time window for matching transactions (in seconds)'),
('reconciliation_amount_tolerance', '0.01', 'Acceptable amount difference for matching'),
('blockchain_confirmation_threshold', '3', 'Minimum confirmations required'),
('alert_large_deposit_threshold', '10000', 'Alert threshold for large deposits (USD equivalent)'),
('alert_large_withdrawal_threshold', '5000', 'Alert threshold for large withdrawals (USD equivalent)'),
('monitoring_enabled', 'true', 'Enable/disable blockchain monitoring'),
('auto_reconciliation_enabled', 'true', 'Enable/disable automatic reconciliation')
ON CONFLICT (config_key) DO NOTHING;

-- =====================================================
-- GRANTS (if needed for specific users)
-- =====================================================

-- Grant permissions to application user
-- GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO oasis_user;
-- GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO oasis_user;

-- =====================================================
-- COMMENTS
-- =====================================================

COMMENT ON TABLE players IS 'Casino players information';
COMMENT ON TABLE player_wallets IS 'Cryptocurrency wallets associated with players';
COMMENT ON TABLE casino_transactions IS 'Deposit and withdrawal transactions from casino platform';
COMMENT ON TABLE blockchain_transactions IS 'Transactions monitored from blockchain';
COMMENT ON TABLE reconciliation_results IS 'Results of matching casino and blockchain transactions';
COMMENT ON TABLE alerts IS 'System alerts and notifications';
COMMENT ON TABLE notification_logs IS 'Log of sent notifications';
COMMENT ON TABLE system_config IS 'System configuration parameters';
COMMENT ON TABLE csv_uploads IS 'CSV file upload history and processing status';
COMMENT ON TABLE audit_logs IS 'Audit trail for system changes';

-- =====================================================
-- END OF SCHEMA
-- =====================================================
