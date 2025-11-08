# Platform Sync Service - Setup Guide

## Current Status

✅ **IMPLEMENTATION COMPLETE** - The Metabase integration is fully implemented and ready to use.

### What's Ready

- ✅ All Metabase integration modules built and tested
- ✅ TypeScript compilation successful
- ✅ Database migration script ready
- ✅ Configuration file created with your API key
- ✅ Comprehensive documentation available
- ✅ Service ready to deploy

### What's Pending

- ⏳ **Metabase Card IDs** - Currently using placeholders (999 for both deposit and withdrawal)
- ⏳ **Transaction Data** - Waiting for data in Metabase bi_payment schema (deposit and withdrawal tables)
- ✅ **Column Mapping** - Pre-configured to match your bi_payment schema (wallet_id, created_at, external_id, meta)

## Quick Start

### Step 1: Run Database Migration

Apply the Metabase schema changes:

```bash
# Connect to your PostgreSQL database
cd "/Users/suas/Documents/Usman/Oasis Wallets Monitoring System"

# Option A: If using Docker
docker exec -i postgres psql -U oasis_user -d oasis_monitor < backend/database/init/03-metabase-integration.sql

# Option B: If using local PostgreSQL
psql -U oasis_user -d oasis_monitor -f backend/database/init/03-metabase-integration.sql
```

### Step 2: Test the Service (Dry Run Mode)

The service is already configured with `DRY_RUN_MODE=false` in `.env`. To test without saving to database:

```bash
cd backend/platform-sync

# Edit .env and change:
# DRY_RUN_MODE=true

# Start in development mode
npm run start:dev
```

**Expected Output:**
```
========================================
🔄 PLATFORM SYNC SERVICE STARTED
========================================
Environment: development
Database: oasis_monitor@postgres:5432
Metabase Integration: ✅ Enabled
Sync Interval: 5 minute(s)
Incremental Sync: ✅ Enabled
Dry Run Mode: ⚠️  Enabled
========================================

✅ Database connection established
✅ Metabase configuration validated
Configuration: {
  baseUrl: 'https://reporting.bttrn.com',
  depositCardId: 999,
  withdrawalCardId: 999,
  ...
}
⚠️  Metabase connection test failed - will retry during sync
```

Note: Connection test will fail until you have valid Card IDs with data.

### Step 3: When You Have Data in Metabase

Once you have transaction data in the `bi_payment` schema:

#### 3.1 Create Metabase Questions (Dual-Card Mode)

Since your data is split into separate `deposit` and `withdrawal` tables, you need to create TWO questions:

**Deposit Question:**
1. Go to https://reporting.bttrn.com
2. Navigate to Database > bi_payment schema > deposit table
3. Create a new question including these columns:
   - transaction_id
   - wallet_id (this is your wallet address)
   - amount
   - currency
   - status (completed/pending/failed)
   - created_at (this is your timestamp)
   - external_id (platform reference)
   - user_id
   - meta (metadata)
4. **Save the question** and note the Card ID from the URL (e.g., `/question/123`)

**Withdrawal Question:**
1. Repeat the same steps for the `withdrawal` table
2. Use the same columns as above
3. **Save the question** and note this Card ID as well (e.g., `/question/456`)

#### 3.2 Update Configuration

Edit `/backend/platform-sync/.env`:

```bash
# Update these lines with your actual Card IDs
METABASE_DEPOSIT_CARD_ID=123      # Replace with deposit Card ID
METABASE_WITHDRAWAL_CARD_ID=456   # Replace with withdrawal Card ID

# Column mappings are already configured to match bi_payment schema:
METABASE_COL_WALLET_ADDRESS=wallet_id       # Maps wallet_id → wallet_address
METABASE_COL_TIMESTAMP=created_at           # Maps created_at → timestamp
METABASE_COL_PLATFORM_REFERENCE=external_id # Maps external_id → platform_reference
METABASE_COL_METADATA=meta                  # Maps meta → metadata
# (Other columns already match)
```

#### 3.3 Turn Off Dry Run Mode

```bash
# In .env, change:
DRY_RUN_MODE=false
```

#### 3.4 Start the Service

```bash
cd backend/platform-sync
npm run start:dev
```

**Expected Output:**
```
✅ Metabase connection test successful
🚀 Running initial Metabase sync...
[Sync] Starting Metabase sync...
[Sync] Dual-card mode detected - fetching from deposit and withdrawal cards separately
[Sync] Fetching deposits from card 123...
[Transformer] Transforming 75 records...
[Transformer] Auto-tagging as: deposit
[Transformer] Successfully transformed 75 records
[Sync] Deposits: 75 valid, 0 invalid
[Sync] Fetching withdrawals from card 456...
[Transformer] Transforming 75 records...
[Transformer] Auto-tagging as: withdrawal
[Transformer] Successfully transformed 75 records
[Sync] Withdrawals: 75 valid, 0 invalid
[Sync] Storing transactions in database...
[Sync] ✅ Sync completed in 2340ms
[Sync] Fetched: 150, Inserted: 150, Updated: 0, Failed: 0
```

## Configuration Reference

### Environment Variables

**Required:**
- `METABASE_BASE_URL` - https://reporting.bttrn.com ✅
- `METABASE_API_KEY` - Your API key ✅
- `METABASE_DEPOSIT_CARD_ID` - Currently: 999 (placeholder) ⏳
- `METABASE_WITHDRAWAL_CARD_ID` - Currently: 999 (placeholder) ⏳

**Optional:**
- `METABASE_POLL_INTERVAL` - Default: 300000 (5 minutes)
- `DRY_RUN_MODE` - Set to `true` for testing
- `ENABLE_INCREMENTAL_SYNC` - Default: true

### Database Schema

The migration creates:

**Tables:**
- `metabase_sync_status` - Tracks sync operations
- `metabase_sync_errors` - Logs sync errors

**Columns added to casino_transactions:**
- `transaction_id` - Unique transaction ID
- `platform_reference` - Platform reference
- `user_id` - User ID
- `session_id` - Session ID
- `ip_address` - IP address
- `synced_at` - Sync timestamp
- `timestamp` - Transaction timestamp

**Views:**
- `metabase_recent_syncs` - Recent sync history
- `metabase_transactions` - All Metabase-sourced transactions

## Monitoring

### Check Sync Status

```sql
-- Recent sync operations
SELECT * FROM metabase_recent_syncs LIMIT 10;

-- Sync statistics
SELECT * FROM get_metabase_sync_stats();

-- Recent errors
SELECT * FROM metabase_sync_errors ORDER BY occurred_at DESC LIMIT 20;
```

### Service Logs

The service logs detailed information:
- Connection status
- Sync operations
- Records processed
- Errors and warnings
- Performance metrics

## Troubleshooting

### "Card ID 999 not found"

**Solution:** Update `METABASE_CARD_ID` in `.env` with your actual Card ID once you create the Metabase question.

### "No response received from Metabase server"

**Possible causes:**
- Network connectivity issues
- Metabase server down
- Firewall blocking connection

**Solution:** Test connection manually:
```bash
curl -H "X-API-KEY: mb_EOYOqzAKOCIc9qqy1oJKO1am1MR8g4M1fcWLsKZ3pY0=" \
  https://reporting.bttrn.com/api/user/current
```

### "Validation errors"

**Cause:** Column mapping doesn't match Metabase query

**Solution:**
1. Check column names in your Metabase question
2. Update `METABASE_COL_*` variables in `.env`

## Production Deployment

When ready for production:

### 1. Build the Service

```bash
cd backend/platform-sync
npm run build
```

### 2. Start in Production Mode

```bash
NODE_ENV=production npm start
```

### 3. Use Docker (Recommended)

The service is already configured in your `docker-compose.yml`. Just rebuild:

```bash
cd "/Users/suas/Documents/Usman/Oasis Wallets Monitoring System"
docker-compose build platform-sync
docker-compose up -d platform-sync
```

### 4. Monitor Logs

```bash
docker logs -f platform-sync
```

## Next Steps Checklist

- [ ] Run database migration (`03-metabase-integration.sql`)
- [ ] Test service in dry run mode (optional)
- [ ] Wait for transaction data in Metabase bi_payment schema
- [ ] Create Metabase question for deposit table
- [ ] Create Metabase question for withdrawal table
- [ ] Get both Card IDs from question URLs
- [ ] Update `METABASE_DEPOSIT_CARD_ID` in `.env`
- [ ] Update `METABASE_WITHDRAWAL_CARD_ID` in `.env`
- [ ] Column mappings are pre-configured (wallet_id, created_at, etc.)
- [ ] Turn off dry run mode if enabled (`DRY_RUN_MODE=false`)
- [ ] Start service and verify sync works
- [ ] Monitor sync statistics in database
- [ ] Deploy to production via Docker

## Support

For detailed documentation, see:
- `METABASE_INTEGRATION.md` - Complete integration guide
- `.env.example` - Configuration reference
- `src/metabase/` - Source code with inline documentation

---

**Current Configuration:**
- Base URL: https://reporting.bttrn.com ✅
- API Key: Configured ✅
- Deposit Card ID: 999 (placeholder) ⏳
- Withdrawal Card ID: 999 (placeholder) ⏳
- Mode: Dual-card (deposit/withdrawal separation) ✅
- Column Mapping: Pre-configured for bi_payment schema ✅
- Database: PostgreSQL ✅
- Build Status: ✅ Successful
