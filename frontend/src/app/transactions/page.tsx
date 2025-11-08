'use client'

import { useState, useEffect } from 'react'
import { DashboardLayout } from '@/components/layout/DashboardLayout'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useWebSocket } from '@/hooks/useWebSocket'
import axios from 'axios'

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000'

export default function TransactionsPage() {
  const queryClient = useQueryClient()
  const { isConnected, on, off } = useWebSocket()
  const [activeTab, setActiveTab] = useState<'casino' | 'blockchain'>('casino')
  const [searchTerm, setSearchTerm] = useState('')
  const [filterType, setFilterType] = useState<string>('all')
  const [filterCurrency, setFilterCurrency] = useState<string>('all')
  const [filterStatus, setFilterStatus] = useState<string>('all')
  const [currentPage, setCurrentPage] = useState(1)
  const limit = 20

  // Fetch casino transactions
  const { data: casinoData, isLoading: casinoLoading } = useQuery({
    queryKey: ['casino-transactions', currentPage],
    queryFn: async () => {
      const offset = (currentPage - 1) * limit
      const { data } = await axios.get(`${API_URL}/api/v1/transactions/casino?limit=${limit}&offset=${offset}`)
      return data
    },
    enabled: activeTab === 'casino',
    refetchInterval: 30000,
  })

  // Fetch blockchain transactions
  const { data: blockchainData, isLoading: blockchainLoading } = useQuery({
    queryKey: ['blockchain-transactions', currentPage],
    queryFn: async () => {
      const offset = (currentPage - 1) * limit
      const { data } = await axios.get(`${API_URL}/api/v1/transactions/blockchain?limit=${limit}&offset=${offset}`)
      return data
    },
    enabled: activeTab === 'blockchain',
    refetchInterval: 30000,
  })

  // WebSocket listeners
  useEffect(() => {
    const handleNewTransaction = () => {
      queryClient.invalidateQueries({ queryKey: ['casino-transactions'] })
      queryClient.invalidateQueries({ queryKey: ['blockchain-transactions'] })
    }

    on('transaction:new', handleNewTransaction)
    on('transaction:update', handleNewTransaction)

    return () => {
      off('transaction:new', handleNewTransaction)
      off('transaction:update', handleNewTransaction)
    }
  }, [on, off, queryClient])

  const activeData = activeTab === 'casino' ? casinoData : blockchainData
  const isLoading = activeTab === 'casino' ? casinoLoading : blockchainLoading

  // Filter transactions
  const filteredTransactions = activeData?.data?.filter((tx: any) => {
    const matchesSearch =
      tx.player?.player_id?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      tx.player?.username?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      tx.wallet_address?.toLowerCase().includes(searchTerm.toLowerCase())

    const matchesType = filterType === 'all' || tx.transaction_type === filterType
    const matchesCurrency = filterCurrency === 'all' || tx.currency === filterCurrency
    const matchesStatus = filterStatus === 'all' || tx.status === filterStatus

    return matchesSearch && matchesType && matchesCurrency && matchesStatus
  }) || []

  const totalPages = Math.ceil((activeData?.total || 0) / limit)

  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    return date.toLocaleDateString('en-US', { month: '2-digit', day: '2-digit', year: 'numeric' })
  }

  const formatTime = (dateString: string) => {
    const date = new Date(dateString)
    return date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false })
  }

  const getUSDAmount = (amount: number, currency: string) => {
    const rates: any = {
      'BTC': 45000, 'ETH': 2500, 'BNB': 320,
      'USDT': 1, 'USDC': 1, 'MATIC': 0.85,
      'TRX': 0.12, 'AVAX': 35, 'DAI': 1, 'BUSD': 1
    }
    const usdValue = amount * (rates[currency] || 0)
    return usdValue.toLocaleString('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    })
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex justify-between items-center">
          <h1 className="text-3xl font-bold text-neutral-900 dark:text-white">Transactions</h1>
          <div className="flex items-center gap-2">
            <div className={`w-2 h-2 rounded-full ${isConnected ? 'bg-success-500' : 'bg-danger-500'}`} />
            <span className="text-sm text-neutral-600 dark:text-neutral-400">
              {isConnected ? 'Live' : 'Offline'}
            </span>
          </div>
        </div>

        {/* Tabs */}
        <div className="glass-card p-2">
          <nav className="flex gap-2">
            <button
              onClick={() => { setActiveTab('casino'); setCurrentPage(1) }}
              className={`px-4 py-2 rounded-lg font-medium text-sm transition-all ${
                activeTab === 'casino'
                  ? 'bg-primary-600 text-white shadow-md'
                  : 'text-neutral-600 dark:text-neutral-400 hover:bg-white/20 dark:hover:bg-white/5'
              }`}
            >
              Casino Transactions
            </button>
            <button
              onClick={() => { setActiveTab('blockchain'); setCurrentPage(1) }}
              className={`px-4 py-2 rounded-lg font-medium text-sm transition-all ${
                activeTab === 'blockchain'
                  ? 'bg-primary-600 text-white shadow-md'
                  : 'text-neutral-600 dark:text-neutral-400 hover:bg-white/20 dark:hover:bg-white/5'
              }`}
            >
              Blockchain Transactions
            </button>
          </nav>
        </div>

        {/* Filters */}
        <div className="glass-card p-6 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {/* Search */}
            <div>
              <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1">Search</label>
              <input
                type="text"
                placeholder="Player ID, Username, Wallet..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="input w-full"
              />
            </div>

            {/* Type Filter */}
            {activeTab === 'casino' && (
              <div>
                <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1">Type</label>
                <select
                  value={filterType}
                  onChange={(e) => setFilterType(e.target.value)}
                  className="input w-full"
                >
                  <option value="all">All Types</option>
                  <option value="deposit">Deposit</option>
                  <option value="withdrawal">Withdrawal</option>
                </select>
              </div>
            )}

            {/* Currency Filter */}
            <div>
              <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1">Currency</label>
              <select
                value={filterCurrency}
                onChange={(e) => setFilterCurrency(e.target.value)}
                className="input w-full"
              >
                <option value="all">All Currencies</option>
                <option value="BTC">BTC</option>
                <option value="ETH">ETH</option>
                <option value="USDT">USDT</option>
                <option value="BNB">BNB</option>
                <option value="MATIC">MATIC</option>
                <option value="TRX">TRX</option>
                <option value="AVAX">AVAX</option>
              </select>
            </div>

            {/* Status Filter */}
            <div>
              <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1">Status</label>
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="input w-full"
              >
                <option value="all">All Statuses</option>
                <option value="pending">Pending</option>
                <option value="confirmed">Confirmed</option>
                <option value="completed">Completed</option>
                <option value="failed">Failed</option>
              </select>
            </div>
          </div>

          <div className="flex justify-between items-center">
            <p className="text-sm text-neutral-600 dark:text-neutral-400">
              Showing {filteredTransactions.length} of {activeData?.total || 0} transactions
            </p>
            {searchTerm || filterType !== 'all' || filterCurrency !== 'all' || filterStatus !== 'all' ? (
              <button
                onClick={() => {
                  setSearchTerm('')
                  setFilterType('all')
                  setFilterCurrency('all')
                  setFilterStatus('all')
                }}
                className="text-sm text-primary-600 hover:text-primary-700 dark:text-primary-400 dark:hover:text-primary-300 font-medium transition-colors"
              >
                Clear Filters
              </button>
            ) : null}
          </div>
        </div>

        {/* Transactions Table */}
        <div className="glass-card overflow-hidden">
          <div className="overflow-x-auto">
            {isLoading ? (
              <div className="p-8 text-center">
                <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-current border-r-transparent"></div>
                <p className="mt-2 text-neutral-600 dark:text-neutral-400">Loading transactions...</p>
              </div>
            ) : filteredTransactions.length === 0 ? (
              <div className="p-8 text-center text-neutral-500 dark:text-neutral-400">
                No transactions found
              </div>
            ) : (
              <table className="table-container">
                <thead>
                  <tr>
                    {activeTab === 'casino' && (
                      <>
                        <th className="table-header">Player ID</th>
                        <th className="table-header">Username</th>
                        <th className="table-header">Type</th>
                      </>
                    )}
                    {activeTab === 'blockchain' && (
                      <>
                        <th className="table-header">TX Hash</th>
                        <th className="table-header">Direction</th>
                        <th className="table-header">Block</th>
                      </>
                    )}
                    <th className="table-header">Amount</th>
                    <th className="table-header">Currency</th>
                    <th className="table-header">Amount (USD)</th>
                    <th className="table-header">Wallet</th>
                    <th className="table-header">Status</th>
                    <th className="table-header">Date</th>
                    <th className="table-header">Time</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredTransactions.map((tx: any) => (
                    <tr key={tx.id} className="table-row">
                      {activeTab === 'casino' && (
                        <>
                          <td className="px-6 py-4 text-sm text-neutral-900 dark:text-white">{tx.player?.player_id || 'N/A'}</td>
                          <td className="px-6 py-4 text-sm text-neutral-900 dark:text-white">{tx.player?.username || 'Unknown'}</td>
                          <td className="px-6 py-4 text-sm">
                            <span className={tx.transaction_type === 'deposit' ? 'badge badge-success' : 'badge badge-danger'}>
                              {tx.transaction_type}
                            </span>
                          </td>
                        </>
                      )}
                      {activeTab === 'blockchain' && (
                        <>
                          <td className="px-6 py-4 text-sm font-mono text-xs text-neutral-900 dark:text-white">{tx.tx_hash?.substring(0, 12)}...</td>
                          <td className="px-6 py-4 text-sm">
                            <span className={tx.is_incoming ? 'badge badge-success' : 'badge badge-danger'}>
                              {tx.is_incoming ? 'Incoming' : 'Outgoing'}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-sm text-neutral-600 dark:text-neutral-400">{tx.block_number || 'N/A'}</td>
                        </>
                      )}
                      <td className="px-6 py-4 text-sm font-medium text-neutral-900 dark:text-white">{parseFloat(tx.amount).toFixed(4)}</td>
                      <td className="px-6 py-4 text-sm text-neutral-900 dark:text-white">{tx.currency}</td>
                      <td className="px-6 py-4 text-sm font-medium text-success-600 dark:text-success-400">
                        {getUSDAmount(parseFloat(tx.amount), tx.currency)}
                      </td>
                      <td className="px-6 py-4 text-sm font-mono text-xs text-neutral-600 dark:text-neutral-400">{tx.wallet_address?.substring(0, 12)}...</td>
                      <td className="px-6 py-4 text-sm">
                        <span className="badge badge-primary">{tx.status}</span>
                      </td>
                      <td className="px-6 py-4 text-sm text-neutral-500 dark:text-neutral-400">
                        {formatDate(activeTab === 'casino' ? tx.created_at : tx.block_timestamp)}
                      </td>
                      <td className="px-6 py-4 text-sm text-neutral-500 dark:text-neutral-400">
                        {formatTime(activeTab === 'casino' ? tx.created_at : tx.block_timestamp)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="px-6 py-4 border-t border-neutral-200/50 dark:border-neutral-800/50 flex items-center justify-between">
              <div className="text-sm text-neutral-700 dark:text-neutral-300">
                Page {currentPage} of {totalPages}
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
                  className="btn btn-secondary"
                >
                  Previous
                </button>
                <button
                  onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                  disabled={currentPage === totalPages}
                  className="btn btn-secondary"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  )
}
