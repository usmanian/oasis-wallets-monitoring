import { BlockchainMonitor } from './services/blockchain-monitor';

console.log('🔗 Starting Blockchain Monitor Service...');

const monitor = new BlockchainMonitor();

// Start monitoring
monitor.start().catch((error) => {
  console.error('❌ Failed to start blockchain monitor:', error);
  process.exit(1);
});

// Graceful shutdown
process.on('SIGTERM', async () => {
  console.log('📡 Shutting down blockchain monitor...');
  await monitor.stop();
  process.exit(0);
});
