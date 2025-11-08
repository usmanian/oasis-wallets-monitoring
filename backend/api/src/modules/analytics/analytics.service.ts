import { Injectable } from '@nestjs/common';

@Injectable()
export class AnalyticsService {
  async getDashboardData() {
    // Mock data - implement real queries
    return {
      totalTransactions: 1250,
      matchedTransactions: 1100,
      pendingReconciliation: 150,
      activeAlerts: 5,
      recentActivity: [],
    };
  }

  async getTransactionChartData(period: string) {
    // Mock chart data
    return {
      labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
      deposits: [45, 52, 48, 60, 55, 58, 62],
      withdrawals: [23, 28, 25, 30, 27, 29, 31],
    };
  }
}
