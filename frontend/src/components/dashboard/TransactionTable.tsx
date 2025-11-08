'use client'

import { useQuery, useQueryClient } from '@tanstack/react-query'
import axios from 'axios'
import { useEffect, useState } from 'react'
import { useWebSocket } from '../../hooks/useWebSocket'

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000'

export function TransactionTable() {
  const queryClient = useQueryClient()
  const { isConnected, on, off } = useWebSocket()
  const [newTxCount, setNewTxCount] = useState(0)

  const { data } = useQuery({
    queryKey: ['transactions'],
    queryFn: async () => {
      const { data } = await axios.get(`${API_URL}/api/v1/transactions/casino?limit=10`)
      return data
    },
    refetchInterval: 30000, // Fallback: refetch every 30 seconds
  })

  useEffect(() => {
    // Listen for new transaction events
    const handleNewTransaction = (eventData: any) => {
      console.log('📨 New transaction received via WebSocket:', eventData)
      setNewTxCount(prev => prev + 1)
      // Invalidate and refetch transactions
      queryClient.invalidateQueries({ queryKey: ['transactions'] })

      // Reset counter after 3 seconds
      setTimeout(() => setNewTxCount(prev => Math.max(0, prev - 1)), 3000)
    }

    // Listen for reconciliation updates
    const handleReconciliationUpdate = (eventData: any) => {
      console.log('🔄 Reconciliation update received:', eventData)
      queryClient.invalidateQueries({ queryKey: ['transactions'] })
    }

    on('transaction:new', handleNewTransaction)
    on('reconciliation:update', handleReconciliationUpdate)

    return () => {
      off('transaction:new', handleNewTransaction)
      off('reconciliation:update', handleReconciliationUpdate)
    }
  }, [on, off, queryClient])

  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    return date.toLocaleDateString('en-US', {
      month: '2-digit',
      day: '2-digit',
      year: 'numeric'
    })
  }

  const formatTime = (dateString: string) => {
    const date = new Date(dateString)
    return date.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false
    })
  }

  // Mock USD conversion rates (in production, this would come from API)
  const getUSDAmount = (amount: number, currency: string) => {
    const rates: any = {
      'BTC': 45000,
      'ETH': 2500,
      'BNB': 320,
      'USDT': 1,
      'USDC': 1,
      'MATIC': 0.85,
      'TRX': 0.12,
      'AVAX': 35,
      'DAI': 1,
      'BUSD': 1
    }
    const usdValue = amount * (rates[currency] || 0)
    return usdValue.toLocaleString('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    })
  }

  // Convert gas fee to USD using same rates
  const getGasFeeUSD = (gasFee: number, currency: string) => {
    const rates: any = {
      'BTC': 45000,
      'ETH': 2500,
      'BNB': 320,
      'USDT': 1,
      'USDC': 1,
      'MATIC': 0.85,
      'TRX': 0.12,
      'AVAX': 35,
      'DAI': 1,
      'BUSD': 1
    }
    const usdValue = gasFee * (rates[currency] || 0)
    return usdValue.toLocaleString('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    })
  }

  // Determine who paid the gas fee based on blockchain mechanism
  // Deposits: Player pays (they initiate the on-chain transaction)
  // Withdrawals: Platform pays (platform sends from hot wallet)
  const getFeePayer = (transactionType: string, metadata: any) => {
    // Check for explicit override in metadata
    if (metadata?.fee_payer) {
      return metadata.fee_payer
    }

    // Default logic based on transaction type
    // Deposits = Player initiated transaction = Player pays gas
    // Withdrawals = Platform sends from hot wallet = Platform pays gas
    return transactionType === 'deposit' ? 'Player' : 'Platform'
  }

  return (
    <div className="glass-card">
      <div className="px-6 py-4 border-b-2 border-neutral-300 dark:border-neutral-700 flex justify-between items-center">
        <h2 className="text-lg font-semibold text-neutral-900 dark:text-white">Recent Transactions</h2>
        <div className="flex items-center gap-3">
          {newTxCount > 0 && (
            <span className="badge-success animate-pulse">
              +{newTxCount} new
            </span>
          )}
          <div className="flex items-center gap-2">
            <div className={`w-2 h-2 rounded-full ${isConnected ? 'bg-green-500 animate-pulse' : 'bg-red-500'}`} />
            <span className="text-xs text-neutral-600 dark:text-neutral-300 font-medium">
              {isConnected ? 'Live' : 'Offline'}
            </span>
          </div>
        </div>
      </div>
      <div className="overflow-x-auto">
        <table className="table-container">
          <thead className="bg-neutral-50/50 dark:bg-neutral-900/50">
            <tr>
              <th className="table-header">Player ID</th>
              <th className="table-header">Username</th>
              <th className="table-header">Type</th>
              <th className="table-header">Amount</th>
              <th className="table-header">Currency</th>
              <th className="table-header">Amount (USD)</th>
              <th className="table-header">Gas Fee</th>
              <th className="table-header">Gas Fee (USD)</th>
              <th className="table-header">Fee Paid By</th>
              <th className="table-header">Wallet</th>
              <th className="table-header">Status</th>
              <th className="table-header">Date</th>
              <th className="table-header">Time</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-200/50 dark:divide-neutral-800/30">
            {data?.data?.map((tx: any) => (
              <tr key={tx.id} className="table-row">
                <td className="px-6 py-4 text-sm text-neutral-900 dark:text-white">
                  {tx.player?.player_id || 'N/A'}
                </td>
                <td className="px-6 py-4 text-sm text-neutral-900 dark:text-white">
                  {tx.player?.username || 'Unknown'}
                </td>
                <td className="px-6 py-4 text-sm">
                  <span className={tx.transaction_type === 'deposit' ? 'badge-success' : 'badge-danger'}>
                    {tx.transaction_type}
                  </span>
                </td>
                <td className="px-6 py-4 text-sm font-medium text-neutral-900 dark:text-white">
                  {parseFloat(tx.amount).toFixed(4)}
                </td>
                <td className="px-6 py-4 text-sm text-neutral-600 dark:text-neutral-300">{tx.currency}</td>
                <td className="px-6 py-4 text-sm font-medium text-success-600 dark:text-success-400">
                  {getUSDAmount(parseFloat(tx.amount), tx.currency)}
                </td>
                <td className="px-6 py-4 text-sm text-neutral-600 dark:text-neutral-400 font-mono text-xs">
                  {tx.metadata?.gas_fee ? `${parseFloat(tx.metadata.gas_fee).toFixed(6)} ${tx.currency}` : 'N/A'}
                </td>
                <td className="px-6 py-4 text-sm font-medium text-warning-600 dark:text-warning-400">
                  {tx.metadata?.gas_fee ? getGasFeeUSD(parseFloat(tx.metadata.gas_fee), tx.currency) : 'N/A'}
                </td>
                <td className="px-6 py-4 text-sm">
                  <span className={getFeePayer(tx.transaction_type, tx.metadata) === 'Player' ? 'badge-warning' : 'badge-primary'}>
                    {getFeePayer(tx.transaction_type, tx.metadata)}
                  </span>
                </td>
                <td className="px-6 py-4 text-sm font-mono text-xs text-neutral-600 dark:text-neutral-400">
                  {tx.wallet_address?.substring(0, 12)}...
                </td>
                <td className="px-6 py-4 text-sm">
                  <span className="badge-primary">{tx.status}</span>
                </td>
                <td className="px-6 py-4 text-sm text-neutral-500 dark:text-neutral-400">
                  {formatDate(tx.created_at)}
                </td>
                <td className="px-6 py-4 text-sm text-neutral-500 dark:text-neutral-400">
                  {formatTime(tx.created_at)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
