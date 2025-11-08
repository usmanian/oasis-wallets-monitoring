import { ReconciliationService } from './services/reconciliation.service';

const service = new ReconciliationService();

// Start the reconciliation service
service.start().catch((error) => {
  console.error('Failed to start reconciliation service:', error);
  process.exit(1);
});

// Handle graceful shutdown
process.on('SIGINT', async () => {
  console.log('\n🛑 Shutting down reconciliation engine...');
  await service.stop();
  process.exit(0);
});

process.on('SIGTERM', async () => {
  console.log('\n🛑 Shutting down reconciliation engine...');
  await service.stop();
  process.exit(0);
});
