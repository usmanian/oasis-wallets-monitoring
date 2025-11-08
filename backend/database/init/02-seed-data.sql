-- =====================================================
-- SAMPLE DATA FOR TESTING
-- =====================================================

-- Sample Players
INSERT INTO players (id, player_id, username, email) VALUES
('550e8400-e29b-41d4-a716-446655440001', 'PLAYER001', 'john_doe', 'john@example.com'),
('550e8400-e29b-41d4-a716-446655440002', 'PLAYER002', 'jane_smith', 'jane@example.com'),
('550e8400-e29b-41d4-a716-446655440003', 'PLAYER003', 'bob_wilson', 'bob@example.com');

-- Sample Wallets
INSERT INTO player_wallets (player_id, wallet_address, blockchain, currency, label, is_active) VALUES
('550e8400-e29b-41d4-a716-446655440001', '0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb', 'ethereum', 'ETH', 'Main ETH Wallet', true),
('550e8400-e29b-41d4-a716-446655440001', '0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb', 'ethereum', 'USDT', 'USDT Wallet', true),
('550e8400-e29b-41d4-a716-446655440002', '0x8f3Cf7ad23Cd3CaDbD9735AFf958023239c6A063', 'polygon', 'MATIC', 'Polygon Wallet', true),
('550e8400-e29b-41d4-a716-446655440002', '0x8f3Cf7ad23Cd3CaDbD9735AFf958023239c6A063', 'polygon', 'USDC', 'USDC Polygon', true),
('550e8400-e29b-41d4-a716-446655440003', 'bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh', 'bitcoin', 'BTC', 'Bitcoin Wallet', true),
('550e8400-e29b-41d4-a716-446655440003', '0xbb4CdB9CBd36B01bD1cBaEBF2De08d9173bc095c', 'bsc', 'BNB', 'BSC Wallet', true);

-- Sample Casino Transactions
INSERT INTO casino_transactions (id, platform_tx_id, player_id, wallet_address, transaction_type, amount, currency, blockchain, status, platform_created_at) VALUES
('650e8400-e29b-41d4-a716-446655440001', 'CASINO_TX_001', '550e8400-e29b-41d4-a716-446655440001', '0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb', 'deposit', 1.5, 'ETH', 'ethereum', 'confirmed', NOW() - INTERVAL '2 hours'),
('650e8400-e29b-41d4-a716-446655440002', 'CASINO_TX_002', '550e8400-e29b-41d4-a716-446655440002', '0x8f3Cf7ad23Cd3CaDbD9735AFf958023239c6A063', 'deposit', 1000.00, 'USDC', 'polygon', 'confirmed', NOW() - INTERVAL '1 hour'),
('650e8400-e29b-41d4-a716-446655440003', 'CASINO_TX_003', '550e8400-e29b-41d4-a716-446655440001', '0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb', 'withdrawal', 500.00, 'USDT', 'ethereum', 'pending', NOW() - INTERVAL '30 minutes'),
('650e8400-e29b-41d4-a716-446655440004', 'CASINO_TX_004', '550e8400-e29b-41d4-a716-446655440003', 'bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh', 'deposit', 0.05, 'BTC', 'bitcoin', 'confirmed', NOW() - INTERVAL '3 hours');

-- Sample Blockchain Transactions (matching some casino transactions)
INSERT INTO blockchain_transactions (id, tx_hash, wallet_address, blockchain, from_address, to_address, amount, currency, confirmations, block_number, block_timestamp, status, is_incoming) VALUES
('750e8400-e29b-41d4-a716-446655440001', '0xabc123def456...', '0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb', 'ethereum', '0x123...', '0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb', 1.5, 'ETH', 12, 18000000, NOW() - INTERVAL '2 hours', 'confirmed', true),
('750e8400-e29b-41d4-a716-446655440002', '0xdef789ghi012...', '0x8f3Cf7ad23Cd3CaDbD9735AFf958023239c6A063', 'polygon', '0x456...', '0x8f3Cf7ad23Cd3CaDbD9735AFf958023239c6A063', 1000.00, 'USDC', 8, 45000000, NOW() - INTERVAL '1 hour', 'confirmed', true),
('750e8400-e29b-41d4-a716-446655440003', 'bc1234567890abcdef...', 'bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh', 'bitcoin', 'bc1...', 'bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh', 0.05, 'BTC', 6, 800000, NOW() - INTERVAL '3 hours', 'confirmed', true);

-- Sample Reconciliation Results
INSERT INTO reconciliation_results (casino_tx_id, blockchain_tx_id, status, match_score, amount_difference, time_difference_seconds, auto_matched) VALUES
('650e8400-e29b-41d4-a716-446655440001', '750e8400-e29b-41d4-a716-446655440001', 'matched', 100.00, 0.00, 120, true),
('650e8400-e29b-41d4-a716-446655440002', '750e8400-e29b-41d4-a716-446655440002', 'matched', 100.00, 0.00, 85, true);

-- Sample Alerts
INSERT INTO alerts (alert_type, severity, title, message, casino_tx_id, acknowledged) VALUES
('large_deposit', 'medium', 'Large ETH Deposit Detected', 'Player PLAYER001 deposited 1.5 ETH (approx $3,000 USD)', '650e8400-e29b-41d4-a716-446655440001', false),
('large_deposit', 'medium', 'Large USDC Deposit Detected', 'Player PLAYER002 deposited 1,000 USDC', '650e8400-e29b-41d4-a716-446655440002', false);
