# Metabase Integration - Platform Sync Service

## Overview

The Platform Sync Service now integrates with Metabase to fetch casino transaction data directly from Metabase instead of accessing the database directly. This integration provides a clean separation of concerns and allows the BI team to manage data access through Metabase.

## Architecture

```
┌─────────────┐      API       ┌──────────────┐     Transform    ┌──────────────┐
│  Metabase   │ ────────────> │ Sync Service │ ───────────────> │  PostgreSQL  │
│   (BI Tool) │   (REST API)   │   (Node.js)  │   (Validation)   │   Database   │
└─────────────┘                └──────────────┘                  └──────────────┘
       │                              │                                  │
       │                              │                                  │
   Casino Platform                 Polling                        Reconciliation
   Transaction Data             (Every 5 min)                         Engine
```

## Components

### 1. Metabase API Client (`src/metabase/client.ts`)
- Handles all HTTP communication with Metabase REST API
- Implements authentication using API keys
- Provides retry logic with exponential backoff
- Supports connection testing

### 2. Data Transformer (`src/metabase/transformer.ts`)
- Transforms Metabase data format to database schema
- Validates all transaction data before insertion
- Handles type conversions and data cleaning
- Supports flexible column mapping

### 3. Sync Service (`src/metabase/sync-service.ts`)
- Orchestrates the entire sync process
- Manages sync status and error tracking
- Supports incremental and full sync modes
- Provides dry-run mode for testing

### 4. Configuration Manager (`src/metabase/config.ts`)
- Loads and validates environment variables
- Manages column mapping configuration
- Provides configuration summaries for logging

## Setup Instructions

### Step 1: Database Migration

Run the database migration to create required tables:

```bash
# The migration script is located at:
# backend/database/init/03-metabase-integration.sql

# If using Docker, rebuild the database container:
cd "Oasis Wallets Monitoring System"
docker-compose down postgres
docker-compose up -d postgres
```

This creates:
- `metabase_sync_status` table - tracks sync operations
- `metabase_sync_errors` table - tracks sync errors
- Adds Metabase-specific columns to `casino_transactions` table

### Step 2: Obtain Metabase Credentials

Coordinate with your IT Manager to obtain:

1. **Metabase Base URL**
   - Example: `https://metabase.yourdomain.com`
   - Should not include trailing slash

2. **Metabase API Key**
   - Generated in Metabase: Settings > Admin > API Keys
   - Create a new API key with read access to transaction data

3. **Metabase Card ID**
   - The ID of the saved question/card containing transaction data
   - Found in URL when viewing the card: `/question/123` (ID is 123)

4. **Column Names**
   - Get the exact column names from the Metabase card
   - Required columns: transaction_id, wallet_address, amount, currency, transaction_type, status, timestamp
   - Optional columns: platform_reference, user_id, session_id, ip_address, metadata

### Step 3: Configure Environment Variables

Copy the example environment file and fill in your values:

```bash
cd backend/platform-sync
cp .env.example .env
```

Edit `.env` and configure the following:

```bash
# Required Metabase Configuration
METABASE_BASE_URL=https://metabase.yourdomain.com
METABASE_API_KEY=your_api_key_here
METABASE_CARD_ID=123

# Optional Configuration (with defaults)
METABASE_POLL_INTERVAL=300000  # 5 minutes
METABASE_TIMEOUT=30000         # 30 seconds
METABASE_RETRY_ATTEMPTS=3
METABASE_RETRY_DELAY=5000      # 5 seconds

# Column Mapping (if different from defaults)
METABASE_COL_TRANSACTION_ID=transaction_id
METABASE_COL_WALLET_ADDRESS=wallet_address
METABASE_COL_AMOUNT=amount
# ... etc
```

### Step 4: Install Dependencies

```bash
cd backend/platform-sync
npm install
```

### Step 5: Build the Service

```bash
npm run build
```

### Step 6: Test the Service

Start in development mode:

```bash
npm run start:dev
```

Watch for log output:
- ✅ Database connection established
- ✅ Metabase configuration validated
- ✅ Metabase connection test successful
- 🚀 Running initial Metabase sync...

## Configuration Options

### Sync Modes

#### Incremental Sync (Default)
Fetches only new transactions since the last sync timestamp:

```bash
ENABLE_INCREMENTAL_SYNC=true
```

#### Full Sync
Fetches all transactions every time:

```bash
ENABLE_INCREMENTAL_SYNC=false
```

### Dry Run Mode

Test the integration without saving to database:

```bash
DRY_RUN_MODE=true
```

This will:
- Fetch data from Metabase
- Transform and validate data
- Log results
- NOT save to database

### Polling Interval

Configure how often to sync from Metabase (in milliseconds):

```bash
METABASE_POLL_INTERVAL=300000  # 5 minutes (recommended minimum)
```

Note: Minimum value is 60000ms (1 minute)

## Column Mapping

The service supports flexible column mapping to handle different Metabase schemas. Configure in `.env`:

```bash
# If your Metabase columns are named differently
METABASE_COL_TRANSACTION_ID=txn_id
METABASE_COL_WALLET_ADDRESS=crypto_wallet
METABASE_COL_AMOUNT=transaction_amount
```

### Required Columns
- `transaction_id` - Unique transaction identifier
- `wallet_address` - Crypto wallet address
- `amount` - Transaction amount
- `currency` - Currency code (BTC, ETH, USDT, etc.)
- `transaction_type` - deposit or withdrawal
- `status` - completed, pending, or failed
- `timestamp` - Transaction timestamp

### Optional Columns
- `platform_reference` - Platform/casino reference ID
- `user_id` - User/player ID
- `session_id` - Session ID
- `ip_address` - IP address
- `metadata` - Additional data (JSON)

## Data Validation

The transformer validates all data before insertion:

### Transaction Type
Accepts: `deposit`, `deposits`, `withdrawal`, `withdrawals` (case-insensitive)

### Status
Accepts:
- Completed: `completed`, `complete`, `success`
- Pending: `pending`, `processing`
- Failed: `failed`, `failure`, `error`

### Amount
- Must be a positive number
- Stored with 8 decimal places for crypto precision

### Timestamp
- Accepts ISO 8601 format
- Accepts Unix timestamps
- Validates date is valid

## Monitoring

### Sync Statistics

View statistics in the logs (displayed hourly):

```
========================================
METABASE SYNC STATISTICS
========================================
Total Syncs: 24
Successful: 23
Failed: 1
Total Records Fetched: 12,456
Total Records Inserted: 11,234
Total Records Updated: 1,198
Total Records Failed: 24
Last Sync: 2025-01-15 14:30:00
Avg Duration: 3.45s
========================================
```

### Database Views

Query sync status:

```sql
-- Recent sync operations
SELECT * FROM metabase_recent_syncs
ORDER BY sync_started_at DESC
LIMIT 10;

-- Metabase-sourced transactions
SELECT * FROM metabase_transactions
WHERE timestamp >= NOW() - INTERVAL '24 hours';

-- Sync statistics
SELECT * FROM get_metabase_sync_stats();
```

### Error Tracking

Errors are tracked in `metabase_sync_errors` table:

```sql
-- Recent sync errors
SELECT
    e.occurred_at,
    e.error_type,
    e.error_message,
    e.transaction_id
FROM metabase_sync_errors e
JOIN metabase_sync_status s ON e.sync_status_id = s.id
ORDER BY e.occurred_at DESC
LIMIT 20;
```

## Troubleshooting

### Connection Errors

**Problem:** `❌ Metabase connection test failed`

**Solutions:**
1. Verify `METABASE_BASE_URL` is correct (no trailing slash)
2. Check network connectivity to Metabase server
3. Verify API key is valid
4. Check firewall/security group rules

### Authentication Errors

**Problem:** `401 Unauthorized`

**Solutions:**
1. Verify API key is correct
2. Ensure API key has read access to the card
3. Regenerate API key if needed

### No Data Returned

**Problem:** `Row count: 0`

**Solutions:**
1. Verify `METABASE_CARD_ID` is correct
2. Check the Metabase card has data
3. If using incremental sync, verify `since_timestamp` parameter is supported
4. Try full sync mode: `ENABLE_INCREMENTAL_SYNC=false`

### Validation Errors

**Problem:** Many records failed validation

**Solutions:**
1. Check column mapping configuration
2. Verify Metabase card returns expected column names
3. Review error details in `metabase_sync_errors` table
4. Check data types match expected format

### Database Errors

**Problem:** Failed to store transactions

**Solutions:**
1. Verify database connection is active
2. Check database schema migration ran successfully
3. Review database logs for constraint violations
4. Ensure `transaction_id` is unique

## Best Practices

### 1. Start with Dry Run Mode
Test the integration without affecting the database:

```bash
DRY_RUN_MODE=true
```

### 2. Use Incremental Sync
More efficient and reduces load on Metabase:

```bash
ENABLE_INCREMENTAL_SYNC=true
```

### 3. Configure Appropriate Poll Interval
- Start with 5 minutes (300000ms)
- Adjust based on data volume and freshness requirements
- Don't poll more frequently than necessary

### 4. Monitor Sync Statistics
- Check logs regularly for errors
- Review sync duration to ensure it completes within interval
- Monitor failed record counts

### 5. Set Up Alerting
- Alert on repeated sync failures
- Alert on high error rates
- Alert on sync duration exceeding threshold

## API Reference

### MetabaseAPIClient

```typescript
const client = new MetabaseAPIClient(config);

// Execute a card
await client.executeCard(cardId, parameters);

// Execute with retry
await client.executeCardWithRetry(cardId, parameters);

// Test connection
await client.testConnection();

// Get card metadata
await client.getCardMetadata(cardId);
```

### MetabaseSyncService

```typescript
const service = new MetabaseSyncService(config, dbPool);

// Run sync
const result = await service.sync({
  incrementalSync: true,
  dryRun: false,
});

// Get statistics
const stats = await service.getSyncStats();

// Test connection
const connected = await service.testConnection();
```

## Security Considerations

### API Key Storage
- Store API key in `.env` file
- Never commit `.env` to version control
- Rotate API keys periodically
- Use environment-specific keys (dev/staging/prod)

### Network Security
- Use HTTPS for Metabase connection
- Configure firewall rules to allow only necessary traffic
- Consider VPN/private network for sensitive data

### Access Control
- Limit API key permissions to read-only
- Restrict card access to transaction data only
- Audit API key usage regularly

## Support

For issues or questions:
1. Check logs for error messages
2. Review this documentation
3. Check `metabase_sync_errors` table
4. Contact IT Manager for Metabase access issues
5. Review Metabase API documentation: https://www.metabase.com/docs/latest/api-documentation

## Future Enhancements

Potential improvements:
- [ ] WebSocket for real-time updates
- [ ] Multiple card support
- [ ] Advanced filtering/querying
- [ ] Prometheus metrics export
- [ ] Grafana dashboard
- [ ] Automated alerting
- [ ] Data quality checks
- [ ] Performance optimizations
