'use client'

import { useState } from 'react'
import { DashboardLayout } from '@/components/layout/DashboardLayout'
import { useQuery } from '@tanstack/react-query'
import axios from 'axios'
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts'

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000'

const COLORS = ['#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#EC4899']

export default function AnalyticsPage() {
  const [period, setPeriod] = useState('30d')

  // Fetch analytics data
  const { data: analyticsData, isLoading } = useQuery({
    queryKey: ['analytics', period],
    queryFn: async () => {
      const { data } = await axios.get(`${API_URL}/api/v1/analytics/dashboard?period=${period}`)
      return data
    },
    refetchInterval: 300000, // 5 minutes
    placeholderData: generateMockData(period),
  })

  const data = analyticsData || generateMockData(period)

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex justify-between items-center">
          <h1 className="text-3xl font-bold text-gray-900">Analytics</h1>
          <div className="flex items-center gap-4">
            <select
              value={period}
              onChange={(e) => setPeriod(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="7d">Last 7 Days</option>
              <option value="30d">Last 30 Days</option>
              <option value="90d">Last 90 Days</option>
            </select>
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <div className="bg-white rounded-lg shadow p-6">
            <p className="text-sm text-gray-600 mb-1">Total Volume</p>
            <p className="text-2xl font-bold text-gray-900">${data.totalVolume.toLocaleString()}</p>
            <p className="text-xs text-green-600 mt-1">↑ {data.volumeChange}% vs previous period</p>
          </div>
          <div className="bg-white rounded-lg shadow p-6">
            <p className="text-sm text-gray-600 mb-1">Total Transactions</p>
            <p className="text-2xl font-bold text-gray-900">{data.totalTransactions.toLocaleString()}</p>
            <p className="text-xs text-green-600 mt-1">↑ {data.transactionsChange}% vs previous period</p>
          </div>
          <div className="bg-white rounded-lg shadow p-6">
            <p className="text-sm text-gray-600 mb-1">Success Rate</p>
            <p className="text-2xl font-bold text-gray-900">{data.successRate}%</p>
            <p className="text-xs text-green-600 mt-1">↑ {data.successRateChange}% vs previous period</p>
          </div>
          <div className="bg-white rounded-lg shadow p-6">
            <p className="text-sm text-gray-600 mb-1">Active Wallets</p>
            <p className="text-2xl font-bold text-gray-900">{data.activeWallets}</p>
            <p className="text-xs text-blue-600 mt-1">{data.newWallets} new this period</p>
          </div>
        </div>

        {/* Transaction Volume Chart */}
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Transaction Volume Over Time</h2>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={data.volumeOverTime}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="date" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Line type="monotone" dataKey="deposits" stroke="#10B981" strokeWidth={2} />
              <Line type="monotone" dataKey="withdrawals" stroke="#EF4444" strokeWidth={2} />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Charts Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Reconciliation Success Rate */}
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Reconciliation Status</h2>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={data.reconciliationStatus}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={(entry) => `${entry.name}: ${entry.value}`}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {data.reconciliationStatus.map((entry: any, index: number) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>

          {/* Currency Distribution */}
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Currency Distribution</h2>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={data.currencyDistribution}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={(entry) => `${entry.name}: ${entry.value}%`}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {data.currencyDistribution.map((entry: any, index: number) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>

          {/* Alert Distribution */}
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Alert Distribution by Severity</h2>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={data.alertDistribution}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="severity" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Bar dataKey="count" fill="#F59E0B" />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Transaction Type Distribution */}
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Deposit vs Withdrawal Trends</h2>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={data.transactionTrends}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="day" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Bar dataKey="deposits" stackId="a" fill="#10B981" />
                <Bar dataKey="withdrawals" stackId="a" fill="#EF4444" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Top Wallets Table */}
        <div className="bg-white rounded-lg shadow">
          <div className="px-6 py-4 border-b border-gray-200">
            <h2 className="text-lg font-semibold text-gray-900">Top Wallets by Volume</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Rank</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Wallet Address</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Blockchain</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Transaction Count</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Total Volume (USD)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {data.topWallets.map((wallet: any, index: number) => (
                  <tr key={index} className="hover:bg-gray-50">
                    <td className="px-6 py-4 text-sm font-medium text-gray-900">#{index + 1}</td>
                    <td className="px-6 py-4 text-sm font-mono text-xs">{wallet.address.substring(0, 12)}...</td>
                    <td className="px-6 py-4 text-sm">
                      <span className="px-2 py-1 rounded bg-purple-100 text-purple-800 text-xs">
                        {wallet.blockchain}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-900">{wallet.count}</td>
                    <td className="px-6 py-4 text-sm font-semibold text-green-600">
                      ${wallet.volume.toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </DashboardLayout>
  )
}

// Mock data generator for placeholder
function generateMockData(period: string) {
  const days = period === '7d' ? 7 : period === '30d' ? 30 : 90

  return {
    totalVolume: 1250000,
    volumeChange: 12.5,
    totalTransactions: 3450,
    transactionsChange: 8.3,
    successRate: 96.5,
    successRateChange: 2.1,
    activeWallets: 156,
    newWallets: 12,

    volumeOverTime: Array.from({ length: days }, (_, i) => ({
      date: new Date(Date.now() - (days - i) * 24 * 60 * 60 * 1000).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      deposits: Math.floor(Math.random() * 50000) + 20000,
      withdrawals: Math.floor(Math.random() * 30000) + 10000,
    })),

    reconciliationStatus: [
      { name: 'Matched', value: 2850 },
      { name: 'Mismatched', value: 120 },
      { name: 'Manual Review', value: 80 },
      { name: 'Pending', value: 400 },
    ],

    currencyDistribution: [
      { name: 'ETH', value: 35 },
      { name: 'BTC', value: 25 },
      { name: 'USDT', value: 20 },
      { name: 'BNB', value: 12 },
      { name: 'Others', value: 8 },
    ],

    alertDistribution: [
      { severity: 'Critical', count: 5 },
      { severity: 'High', count: 15 },
      { severity: 'Medium', count: 35 },
      { severity: 'Low', count: 60 },
    ],

    transactionTrends: Array.from({ length: Math.min(days, 14) }, (_, i) => ({
      day: `Day ${i + 1}`,
      deposits: Math.floor(Math.random() * 50) + 20,
      withdrawals: Math.floor(Math.random() * 30) + 10,
    })),

    topWallets: Array.from({ length: 10 }, (_, i) => ({
      address: `0x${Math.random().toString(16).substring(2, 42)}`,
      blockchain: ['Ethereum', 'BSC', 'Polygon'][Math.floor(Math.random() * 3)],
      count: Math.floor(Math.random() * 100) + 50,
      volume: Math.floor(Math.random() * 100000) + 50000,
    })),
  }
}
