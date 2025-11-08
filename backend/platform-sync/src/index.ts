/**
 * Platform Sync Service
 * Syncs casino transactions from Metabase to the database
 */

import dotenv from 'dotenv';
import { Pool } from 'pg';
import cron from 'node-cron';
import { MetabaseConfigManager, MetabaseSyncService } from './metabase';

// Load environment variables
dotenv.config();

// =====================================================
// DATABASE CONNECTION
// =====================================================

const dbPool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '5432'),
  database: process.env.DB_NAME || 'oasis_monitor',
  user: process.env.DB_USER || 'oasis_user',
  password: process.env.DB_PASSWORD || '',
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000,
});

// Test database connection
dbPool.query('SELECT NOW()')
  .then(() => {
    console.log('✅ Database connection established');
  })
  .catch((err: Error) => {
    console.error('❌ Database connection failed:', err.message);
    process.exit(1);
  });

// =====================================================
// METABASE INTEGRATION
// =====================================================

let metabaseConfig: MetabaseConfigManager | undefined;
let metabaseSyncService: MetabaseSyncService | undefined;
let metabaseEnabled = false;

try {
  // Initialize Metabase configuration
  metabaseConfig = new MetabaseConfigManager();

  if (metabaseConfig.isValid()) {
    console.log('✅ Metabase configuration validated');
    console.log('   Configuration:', metabaseConfig.getConfigSummary());

    // Initialize Metabase sync service
    metabaseSyncService = new MetabaseSyncService(metabaseConfig, dbPool);
    metabaseEnabled = true;

    // Test Metabase connection
    metabaseSyncService.testConnection()
      .then((connected) => {
        if (connected) {
          console.log('✅ Metabase connection test successful');
        } else {
          console.warn('⚠️  Metabase connection test failed - will retry during sync');
        }
      })
      .catch((err) => {
        console.error('❌ Metabase connection test error:', err.message);
      });
  } else {
    console.warn('⚠️  Metabase configuration invalid - Metabase sync disabled');
    console.warn('   Please configure METABASE_BASE_URL, METABASE_API_KEY, and METABASE_CARD_ID');
  }
} catch (error) {
  console.warn('⚠️  Metabase configuration error:', (error as Error).message);
  console.warn('   Metabase sync will be disabled');
}

// =====================================================
// SYNC FUNCTIONS
// =====================================================

/**
 * Execute Metabase sync
 */
async function syncMetabase() {
  if (!metabaseEnabled || !metabaseSyncService) {
    console.log('[Metabase] Sync disabled - skipping');
    return;
  }

  try {
    const incrementalSync = process.env.ENABLE_INCREMENTAL_SYNC !== 'false';
    const dryRun = process.env.DRY_RUN_MODE === 'true';

    console.log('[Metabase] Starting sync...');
    console.log(`[Metabase] Mode: ${incrementalSync ? 'Incremental' : 'Full'} ${dryRun ? '(Dry Run)' : ''}`);

    const result = await metabaseSyncService.sync({
      incrementalSync,
      dryRun,
    });

    if (result.success) {
      console.log('[Metabase] ✅ Sync completed successfully');
      console.log(`[Metabase] Stats: ${result.recordsInserted} inserted, ${result.recordsUpdated} updated, ${result.recordsFailed} failed`);
      console.log(`[Metabase] Duration: ${(result.syncDuration / 1000).toFixed(2)}s`);
    } else {
      console.error('[Metabase] ❌ Sync failed');
      if (result.errors.length > 0) {
        console.error('[Metabase] Errors:', result.errors.slice(0, 5));
      }
    }
  } catch (error) {
    console.error('[Metabase] ❌ Sync error:', (error as Error).message);
  }
}

/**
 * Display sync statistics
 */
async function displaySyncStats() {
  if (!metabaseEnabled || !metabaseSyncService) {
    return;
  }

  try {
    const stats = await metabaseSyncService.getSyncStats();
    console.log('\n========================================');
    console.log('METABASE SYNC STATISTICS');
    console.log('========================================');
    console.log(`Total Syncs: ${stats.total_syncs || 0}`);
    console.log(`Successful: ${stats.successful_syncs || 0}`);
    console.log(`Failed: ${stats.failed_syncs || 0}`);
    console.log(`Total Records Fetched: ${stats.total_records_fetched || 0}`);
    console.log(`Total Records Inserted: ${stats.total_records_inserted || 0}`);
    console.log(`Total Records Updated: ${stats.total_records_updated || 0}`);
    console.log(`Total Records Failed: ${stats.total_records_failed || 0}`);
    console.log(`Last Sync: ${stats.last_sync_time || 'Never'}`);
    console.log(`Avg Duration: ${stats.avg_sync_duration_seconds ? `${parseFloat(stats.avg_sync_duration_seconds).toFixed(2)}s` : 'N/A'}`);
    console.log('========================================\n');
  } catch (error) {
    console.error('[Stats] Error fetching sync statistics:', (error as Error).message);
  }
}

// =====================================================
// SCHEDULED TASKS
// =====================================================

if (metabaseEnabled && metabaseConfig) {
  const pollIntervalMs = metabaseConfig.pollInterval;
  const pollIntervalMinutes = Math.floor(pollIntervalMs / 60000);

  console.log(`\n📅 Scheduling Metabase sync every ${pollIntervalMinutes} minute(s)...`);

  // Convert milliseconds to cron expression
  // For intervals: */5 * * * * = every 5 minutes
  const cronExpression = `*/${pollIntervalMinutes} * * * *`;

  cron.schedule(cronExpression, async () => {
    console.log(`\n[${new Date().toISOString()}] Running scheduled Metabase sync...`);
    await syncMetabase();
  });

  // Run initial sync after 10 seconds
  setTimeout(async () => {
    console.log('\n🚀 Running initial Metabase sync...');
    await syncMetabase();
  }, 10000);

  // Display stats every hour
  cron.schedule('0 * * * *', async () => {
    await displaySyncStats();
  });
}

// =====================================================
// SERVICE STARTUP
// =====================================================

console.log('\n========================================');
console.log('🔄 PLATFORM SYNC SERVICE STARTED');
console.log('========================================');
console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
console.log(`Database: ${process.env.DB_NAME}@${process.env.DB_HOST}:${process.env.DB_PORT}`);
console.log(`Metabase Integration: ${metabaseEnabled ? '✅ Enabled' : '❌ Disabled'}`);

if (metabaseEnabled && metabaseConfig) {
  const pollIntervalMinutes = Math.floor(metabaseConfig.pollInterval / 60000);
  console.log(`Sync Interval: ${pollIntervalMinutes} minute(s)`);
  console.log(`Incremental Sync: ${process.env.ENABLE_INCREMENTAL_SYNC !== 'false' ? '✅ Enabled' : '❌ Disabled'}`);
  console.log(`Dry Run Mode: ${process.env.DRY_RUN_MODE === 'true' ? '⚠️  Enabled' : '❌ Disabled'}`);
}

console.log('========================================\n');

// =====================================================
// GRACEFUL SHUTDOWN
// =====================================================

process.on('SIGINT', async () => {
  console.log('\n\n🛑 Shutting down Platform Sync Service...');

  // Display final stats
  if (metabaseEnabled) {
    await displaySyncStats();
  }

  // Close database connection
  await dbPool.end();
  console.log('✅ Database connection closed');

  console.log('👋 Goodbye!\n');
  process.exit(0);
});

process.on('SIGTERM', async () => {
  console.log('\n\n🛑 Received SIGTERM, shutting down gracefully...');

  // Close database connection
  await dbPool.end();
  console.log('✅ Database connection closed');

  process.exit(0);
});

// =====================================================
// ERROR HANDLING
// =====================================================

process.on('uncaughtException', (error) => {
  console.error('❌ Uncaught Exception:', error);
  process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('❌ Unhandled Rejection at:', promise, 'reason:', reason);
});
