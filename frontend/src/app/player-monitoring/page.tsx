'use client'

import { useState, useEffect, useMemo } from 'react'
import { DashboardLayout } from '@/components/layout/DashboardLayout'
import { PlayerMonitoringStats } from '@/components/player-monitoring/PlayerMonitoringStats'
import { TransactionFilters } from '@/components/player-monitoring/TransactionFilters'
import { SideBySideTransactionTables } from '@/components/player-monitoring/SideBySideTransactionTables'
import { exportPlayerMonitoringToCSV } from '@/utils/csv-export'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useWebSocket } from '@/hooks/useWebSocket'
import axios from 'axios'

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000'

export default function PlayerMonitoringPage() {
  const queryClient = useQueryClient()
  const { isConnected, on, off } = useWebSocket()

  // Filter states
  const [searchTerm, setSearchTerm] = useState('')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [filterCoin, setFilterCoin] = useState('all')
  const [filterPlatform, setFilterPlatform] = useState('all')
  const [filterStatus, setFilterStatus] = useState('all')
  const [exporting, setExporting] = useState(false)

  // Fetch player monitoring data
  const { data, isLoading } = useQuery({
    queryKey: ['player-monitoring', startDate, endDate, filterCoin, filterPlatform, filterStatus],
    queryFn: async () => {
      const params = new URLSearchParams()
      if (startDate) params.append('startDate', startDate)
      if (endDate) params.append('endDate', endDate)
      if (filterCoin !== 'all') params.append('coinType', filterCoin)
      if (filterPlatform !== 'all') params.append('platform', filterPlatform)
      if (filterStatus !== 'all') params.append('status', filterStatus)

      const { data } = await axios.get(`${API_URL}/api/v1/player-monitoring/transactions?${params}`)
      return data
    },
    refetchInterval: 30000, // Refresh every 30 seconds
  })

  // WebSocket listeners for real-time updates
  useEffect(() => {
    const handleNewTransaction = () => {
      queryClient.invalidateQueries({ queryKey: ['player-monitoring'] })
    }

    on('transaction:new', handleNewTransaction)
    on('transaction:update', handleNewTransaction)

    return () => {
      off('transaction:new', handleNewTransaction)
      off('transaction:update', handleNewTransaction)
    }
  }, [on, off, queryClient])

  // Filter transactions by search term
  const filteredTransactions = useMemo(() => {
    if (!data?.transactions) return []

    return data.transactions.filter((tx: any) => {
      if (!searchTerm) return true

      const searchLower = searchTerm.toLowerCase()
      return (
        tx.player_id?.toLowerCase().includes(searchLower) ||
        tx.username?.toLowerCase().includes(searchLower) ||
        tx.wallet_address?.toLowerCase().includes(searchLower)
      )
    })
  }, [data?.transactions, searchTerm])

  // Separate deposits and withdrawals
  const deposits = useMemo(() => {
    return filteredTransactions.filter((tx: any) => tx.transaction_type === 'deposit')
  }, [filteredTransactions])

  const withdrawals = useMemo(() => {
    return filteredTransactions.filter((tx: any) => tx.transaction_type === 'withdrawal')
  }, [filteredTransactions])

  // Calculate statistics
  const stats = useMemo(() => {
    const totalDeposits = deposits.reduce((sum: number, tx: any) => sum + (tx.usd_value || 0), 0)
    const totalWithdrawals = withdrawals.reduce((sum: number, tx: any) => sum + (tx.usd_value || 0), 0)
    const netFlow = totalDeposits - totalWithdrawals

    // Platform breakdowns
    const depositsByPlatform: Record<string, number> = {}
    const withdrawalsByPlatform: Record<string, number> = {}

    deposits.forEach((tx: any) => {
      const platform = tx.platform || 'Unknown'
      depositsByPlatform[platform] = (depositsByPlatform[platform] || 0) + (tx.usd_value || 0)
    })

    withdrawals.forEach((tx: any) => {
      const platform = tx.platform || 'Unknown'
      withdrawalsByPlatform[platform] = (withdrawalsByPlatform[platform] || 0) + (tx.usd_value || 0)
    })

    // Coin type breakdowns
    const depositsByCoin: Record<string, number> = {}
    const withdrawalsByCoin: Record<string, number> = {}

    deposits.forEach((tx: any) => {
      const coin = tx.currency || 'Unknown'
      depositsByCoin[coin] = (depositsByCoin[coin] || 0) + (tx.usd_value || 0)
    })

    withdrawals.forEach((tx: any) => {
      const coin = tx.currency || 'Unknown'
      withdrawalsByCoin[coin] = (withdrawalsByCoin[coin] || 0) + (tx.usd_value || 0)
    })

    return {
      totalDeposits,
      totalWithdrawals,
      netFlow,
      depositCount: deposits.length,
      withdrawalCount: withdrawals.length,
      depositsByPlatform,
      withdrawalsByPlatform,
      depositsByCoin,
      withdrawalsByCoin,
    }
  }, [deposits, withdrawals])

  // Handle CSV export
  const handleExport = async () => {
    setExporting(true)
    try {
      exportPlayerMonitoringToCSV(filteredTransactions, { startDate, endDate })
    } catch (error) {
      console.error('Export failed:', error)
      alert('Failed to export data. Please try again.')
    } finally {
      setExporting(false)
    }
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold text-neutral-900 dark:text-white">
              Player Monitoring
            </h1>
            <p className="text-neutral-600 dark:text-neutral-400 mt-1">
              Track player deposits and withdrawals for reconciliation
            </p>
          </div>
          <div className="flex items-center gap-2">
            <div className={`w-2 h-2 rounded-full ${isConnected ? 'bg-success-500' : 'bg-danger-500'}`} />
            <span className="text-sm text-neutral-600 dark:text-neutral-400">
              {isConnected ? 'Live' : 'Offline'}
            </span>
          </div>
        </div>

        {/* Filters */}
        <TransactionFilters
          searchTerm={searchTerm}
          setSearchTerm={setSearchTerm}
          startDate={startDate}
          setStartDate={setStartDate}
          endDate={endDate}
          setEndDate={setEndDate}
          filterCoin={filterCoin}
          setFilterCoin={setFilterCoin}
          filterPlatform={filterPlatform}
          setFilterPlatform={setFilterPlatform}
          filterStatus={filterStatus}
          setFilterStatus={setFilterStatus}
          onExport={handleExport}
          exporting={exporting}
          resultCount={filteredTransactions.length}
          totalCount={data?.transactions?.length || 0}
        />

        {/* Statistics */}
        <PlayerMonitoringStats stats={stats} />

        {/* Side-by-Side Tables */}
        <SideBySideTransactionTables
          deposits={deposits}
          withdrawals={withdrawals}
          isLoading={isLoading}
        />
      </div>
    </DashboardLayout>
  )
}
