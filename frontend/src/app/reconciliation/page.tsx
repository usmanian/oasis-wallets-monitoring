'use client'

import { useState, useEffect } from 'react'
import { DashboardLayout } from '@/components/layout/DashboardLayout'
import { StatsCards } from '@/components/dashboard/StatsCards'
import { AddressDisplay } from '@/components/common/AddressDisplay'
import { useQuery, useQueryClient, useMutation } from '@tanstack/react-query'
import { useWebSocket } from '@/hooks/useWebSocket'
import { Download, X } from 'lucide-react'
import axios from 'axios'
import {
  getBlockchainExplorerUrl,
  formatTimeDifference,
  formatDate,
  formatDateTime,
  compareAmounts,
  estimateUSDValue,
  formatUSD,
  getMatchStatusIcon,
  parseDiscrepancies,
  getBlockchainDisplayName,
} from '@/utils/blockchain-helpers'
import { exportReconciliationToCSV } from '@/utils/csv-export'

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000'

export default function ReconciliationPage() {
  const queryClient = useQueryClient()
  const { isConnected, on, off } = useWebSocket()
  const [filterStatus, setFilterStatus] = useState<string>('all')
  const [selectedResult, setSelectedResult] = useState<any>(null)
  const [exporting, setExporting] = useState(false)

  // Fetch reconciliation results with relations
  const { data: resultsData, isLoading } = useQuery({
    queryKey: ['reconciliation-results', filterStatus],
    queryFn: async () => {
      let url = `${API_URL}/api/v1/reconciliation`
      if (filterStatus !== 'all') {
        url += `?status=${filterStatus}`
      }
      const { data } = await axios.get(url)
      return data
    },
    refetchInterval: 30000,
  })

  // Run reconciliation mutation
  const runReconciliationMutation = useMutation({
    mutationFn: async () => {
      await axios.post(`${API_URL}/api/v1/reconciliation/run`)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['reconciliation-results'] })
      queryClient.invalidateQueries({ queryKey: ['reconciliation-stats'] })
    },
  })

  // WebSocket listener
  useEffect(() => {
    const handleReconciliationUpdate = () => {
      queryClient.invalidateQueries({ queryKey: ['reconciliation-results'] })
      queryClient.invalidateQueries({ queryKey: ['reconciliation-stats'] })
    }

    on('reconciliation:update', handleReconciliationUpdate)

    return () => {
      off('reconciliation:update', handleReconciliationUpdate)
    }
  }, [on, off, queryClient])

  // Export to CSV
  const handleExport = async () => {
    setExporting(true)
    try {
      // Fetch all results (no filter)
      const { data } = await axios.get(`${API_URL}/api/v1/reconciliation`)
      exportReconciliationToCSV(data)
    } catch (error) {
      console.error('Export failed:', error)
      alert('Failed to export data')
    } finally {
      setExporting(false)
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'matched':
        return 'bg-green-100 text-green-800'
      case 'mismatched':
        return 'bg-red-100 text-red-800'
      case 'manual_review':
        return 'bg-yellow-100 text-yellow-800'
      case 'missing_blockchain':
        return 'bg-orange-100 text-orange-800'
      case 'missing_casino':
        return 'bg-purple-100 text-purple-800'
      default:
        return 'bg-gray-100 text-gray-800'
    }
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex justify-between items-center">
          <h1 className="text-3xl font-bold text-neutral-900 dark:text-white">Reconciliation</h1>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <div
                className={`w-2 h-2 rounded-full ${
                  isConnected ? 'bg-success-500' : 'bg-danger-500'
                }`}
              />
              <span className="text-sm text-neutral-600 dark:text-neutral-400">
                {isConnected ? 'Live' : 'Offline'}
              </span>
            </div>
            <button
              onClick={handleExport}
              disabled={exporting || !resultsData || resultsData.length === 0}
              className="btn btn-success flex items-center gap-2"
            >
              {exporting ? (
                <>
                  <div className="h-4 w-4 animate-spin rounded-full border-2 border-solid border-current border-r-transparent"></div>
                  Exporting...
                </>
              ) : (
                <>
                  <Download className="w-4 h-4" />
                  Export to CSV
                </>
              )}
            </button>
            <button
              onClick={() => runReconciliationMutation.mutate()}
              disabled={runReconciliationMutation.isPending}
              className="btn btn-primary"
            >
              {runReconciliationMutation.isPending ? 'Running...' : 'Run Reconciliation'}
            </button>
          </div>
        </div>

        {/* Stats Cards */}
        <StatsCards />

        {/* Filters */}
        <div className="glass-card p-6">
          <div className="flex items-center gap-4">
            <label className="text-sm font-medium text-neutral-700 dark:text-neutral-300">Filter by Status:</label>
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="input"
            >
              <option value="all">All Statuses</option>
              <option value="matched">Matched</option>
              <option value="mismatched">Mismatched</option>
              <option value="manual_review">Manual Review</option>
              <option value="missing_blockchain">Missing Blockchain</option>
              <option value="missing_casino">Missing Casino</option>
            </select>
          </div>
        </div>

        {/* Results Table */}
        <div className="glass-card overflow-hidden">
          <div className="px-6 py-4 border-b border-neutral-200/50 dark:border-neutral-800/50">
            <h2 className="text-lg font-semibold text-neutral-900 dark:text-white">
              Reconciliation Results
            </h2>
          </div>
          <div className="overflow-x-auto">
            {isLoading ? (
              <div className="p-8 text-center">
                <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-current border-r-transparent"></div>
                <p className="mt-2 text-neutral-600 dark:text-neutral-400">Loading results...</p>
              </div>
            ) : !resultsData || resultsData.length === 0 ? (
              <div className="p-8 text-center text-neutral-500 dark:text-neutral-400">
                No reconciliation results found
              </div>
            ) : (
              <table className="table-container">
                <thead>
                  <tr>
                    <th className="table-header">Match</th>
                    <th className="table-header">Player</th>
                    <th className="table-header">Casino TX ID</th>
                    <th className="table-header">Blockchain TX Hash</th>
                    <th className="table-header">Type</th>
                    <th className="table-header">Amount Match</th>
                    <th className="table-header">Wallet</th>
                    <th className="table-header">Time Diff</th>
                    <th className="table-header">Status</th>
                    <th className="table-header">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {resultsData.map((result: any) => {
                    const casino = result.casinoTransaction || {}
                    const blockchain = result.blockchainTransaction || {}
                    const player = casino.player || {}

                    // Calculate match status
                    const matchStatus = getMatchStatusIcon(result.match_score)

                    // Amount comparison
                    const casinoAmount = Number(casino.amount) || 0
                    const blockchainAmount = Number(blockchain.amount) || 0
                    const amountComparison = compareAmounts(casinoAmount, blockchainAmount)

                    // Time difference
                    const timeDiff =
                      casino.timestamp && blockchain.timestamp
                        ? formatTimeDifference(casino.timestamp, blockchain.timestamp)
                        : null

                    return (
                      <tr key={result.id} className="table-row">
                        {/* Match Status */}
                        <td className="px-4 py-3 text-sm">
                          <div className="flex flex-col items-center">
                            <span className="text-xl">{matchStatus.icon}</span>
                            <span className={`text-xs font-medium ${matchStatus.color}`}>
                              {result.match_score}/100
                            </span>
                          </div>
                        </td>

                        {/* Player Info */}
                        <td className="px-4 py-3 text-sm">
                          <div className="flex flex-col">
                            <span className="font-medium text-gray-900">
                              {casino.player_id || 'N/A'}
                            </span>
                            <span className="text-xs text-gray-500">
                              {player.username || '-'}
                            </span>
                          </div>
                        </td>

                        {/* Casino TX ID */}
                        <td className="px-4 py-3 text-sm">
                          {casino.id ? (
                            <span className="font-mono text-xs">
                              {casino.id.substring(0, 12)}...
                            </span>
                          ) : (
                            <span className="text-gray-400">N/A</span>
                          )}
                        </td>

                        {/* Blockchain TX Hash */}
                        <td className="px-4 py-3 text-sm">
                          {blockchain.tx_hash ? (
                            <AddressDisplay
                              address={blockchain.tx_hash}
                              type="hash"
                              explorerUrl={getBlockchainExplorerUrl(
                                blockchain.blockchain,
                                blockchain.tx_hash
                              )}
                            />
                          ) : (
                            <span className="text-gray-400">N/A</span>
                          )}
                        </td>

                        {/* Type */}
                        <td className="px-4 py-3 text-sm">
                          <span
                            className={`px-2 py-1 rounded text-xs ${
                              casino.transaction_type === 'deposit'
                                ? 'bg-green-100 text-green-800'
                                : 'bg-red-100 text-red-800'
                            }`}
                          >
                            {casino.transaction_type || 'N/A'}
                          </span>
                        </td>

                        {/* Amount Match */}
                        <td className="px-4 py-3 text-sm">
                          <div className="flex flex-col space-y-1">
                            <div className="flex items-center gap-1">
                              <span className="text-xs text-gray-500">C:</span>
                              <span className="font-medium">
                                {casinoAmount.toFixed(4)} {casino.currency}
                              </span>
                            </div>
                            <div className="flex items-center gap-1">
                              <span className="text-xs text-gray-500">B:</span>
                              <span className="font-medium">
                                {blockchainAmount.toFixed(4)} {blockchain.currency}
                              </span>
                            </div>
                            <div className="flex items-center gap-1">
                              <span
                                className={
                                  amountComparison.isMatch
                                    ? 'text-green-600'
                                    : 'text-red-600'
                                }
                              >
                                {amountComparison.isMatch ? '✓ Match' : '✗ Diff'}
                              </span>
                            </div>
                          </div>
                        </td>

                        {/* Wallet Address */}
                        <td className="px-4 py-3 text-sm">
                          {casino.wallet_address ? (
                            <AddressDisplay address={casino.wallet_address} type="address" />
                          ) : (
                            <span className="text-gray-400">N/A</span>
                          )}
                        </td>

                        {/* Time Difference */}
                        <td className="px-4 py-3 text-sm">
                          {timeDiff ? (
                            <div className="flex flex-col">
                              <span
                                className={`text-xs ${
                                  timeDiff.isMatch ? 'text-green-600' : 'text-yellow-600'
                                }`}
                              >
                                {timeDiff.isMatch ? '✓' : '⚠️'} {timeDiff.text}
                              </span>
                            </div>
                          ) : (
                            <span className="text-gray-400">N/A</span>
                          )}
                        </td>

                        {/* Status */}
                        <td className="px-4 py-3 text-sm">
                          <span className={`px-2 py-1 rounded text-xs ${getStatusColor(result.status)}`}>
                            {result.status.replace('_', ' ')}
                          </span>
                        </td>

                        {/* Actions */}
                        <td className="px-4 py-3 text-sm">
                          <button
                            onClick={() => setSelectedResult(result)}
                            className="text-primary-600 hover:text-primary-700 dark:text-primary-400 dark:hover:text-primary-300 font-medium transition-colors"
                          >
                            View Details
                          </button>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            )}
          </div>
        </div>

        {/* Enhanced Detail Modal */}
        {selectedResult && (
          <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <div className="glass-strong rounded-xl p-6 max-w-5xl w-full max-h-[90vh] overflow-y-auto">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-bold text-neutral-900 dark:text-white">
                  Reconciliation Details
                </h2>
                <button
                  onClick={() => setSelectedResult(null)}
                  className="text-neutral-400 hover:text-neutral-600 dark:text-neutral-500 dark:hover:text-neutral-300 transition-colors"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>

              {(() => {
                const casino = selectedResult.casinoTransaction || {}
                const blockchain = selectedResult.blockchainTransaction || {}
                const player = casino.player || {}
                const discrepancies = parseDiscrepancies(selectedResult.discrepancies)
                const matchStatus = getMatchStatusIcon(selectedResult.match_score)

                const casinoMetadata = casino.metadata
                  ? JSON.parse(casino.metadata)
                  : {}
                const blockchainMetadata = blockchain.metadata
                  ? JSON.parse(blockchain.metadata)
                  : {}

                const timeDiff =
                  casino.timestamp && blockchain.timestamp
                    ? formatTimeDifference(casino.timestamp, blockchain.timestamp)
                    : null

                const amountComparison = compareAmounts(
                  Number(casino.amount) || 0,
                  Number(blockchain.amount) || 0
                )

                return (
                  <div className="space-y-6">
                    {/* Match Status */}
                    <div className="bg-gray-50 p-4 rounded-lg">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm text-gray-600 mb-1">Match Status</p>
                          <div className="flex items-center gap-2">
                            <span className="text-3xl">{matchStatus.icon}</span>
                            <span
                              className={`text-3xl font-bold ${matchStatus.color}`}
                            >
                              {selectedResult.match_score}/100
                            </span>
                            <span
                              className={`px-3 py-1 rounded text-sm ${getStatusColor(
                                selectedResult.status
                              )}`}
                            >
                              {selectedResult.status.replace('_', ' ')}
                            </span>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="text-sm text-gray-600 mb-1">Reconciled At</p>
                          <p className="text-sm font-medium">
                            {formatDate(
                              selectedResult.reconciled_at || selectedResult.created_at
                            )}
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Player Information */}
                    <div>
                      <h3 className="font-semibold text-gray-900 mb-2">
                        Player Information
                      </h3>
                      <div className="bg-gray-50 p-4 rounded-lg grid grid-cols-2 gap-4">
                        <div>
                          <p className="text-xs text-gray-600">Player ID</p>
                          <p className="font-medium">{casino.player_id || 'N/A'}</p>
                        </div>
                        <div>
                          <p className="text-xs text-gray-600">Username</p>
                          <p className="font-medium">{player.username || 'N/A'}</p>
                        </div>
                      </div>
                    </div>

                    {/* Side-by-Side Transaction Comparison */}
                    <div>
                      <h3 className="font-semibold text-gray-900 mb-2">
                        Transaction Comparison
                      </h3>
                      <div className="grid grid-cols-2 gap-4">
                        {/* Casino Transaction */}
                        <div className="bg-blue-50 p-4 rounded-lg space-y-3">
                          <h4 className="font-semibold text-blue-900">
                            Casino Platform Transaction
                          </h4>

                          <div>
                            <p className="text-xs text-blue-700">Transaction ID</p>
                            <AddressDisplay
                              address={casino.id || ''}
                              type="hash"
                              showFull={true}
                              className="text-blue-900"
                            />
                          </div>

                          <div>
                            <p className="text-xs text-blue-700">Type</p>
                            <p className="font-medium text-blue-900">
                              {casino.transaction_type || 'N/A'}
                            </p>
                          </div>

                          <div>
                            <p className="text-xs text-blue-700">Amount</p>
                            <p className="font-medium text-blue-900">
                              {Number(casino.amount) || 0} {casino.currency}
                              <span className="text-sm ml-2">
                                ({formatUSD(estimateUSDValue(Number(casino.amount) || 0, casino.currency))})
                              </span>
                            </p>
                          </div>

                          <div>
                            <p className="text-xs text-blue-700">Wallet Address</p>
                            <AddressDisplay
                              address={casino.wallet_address || ''}
                              type="address"
                              showFull={true}
                              className="text-blue-900"
                            />
                          </div>

                          <div>
                            <p className="text-xs text-blue-700">Status</p>
                            <p className="font-medium text-blue-900">
                              {casino.status || 'N/A'}
                            </p>
                          </div>

                          <div>
                            <p className="text-xs text-blue-700">Timestamp</p>
                            <p className="font-medium text-blue-900">
                              {formatDate(casino.timestamp)}
                            </p>
                          </div>

                          <div>
                            <p className="text-xs text-blue-700">Gas Fee</p>
                            <p className="font-medium text-blue-900">
                              {casinoMetadata.gas_fee || '0'} {casino.currency}
                            </p>
                          </div>

                          <div>
                            <p className="text-xs text-blue-700">Fee Paid By</p>
                            <p className="font-medium text-blue-900">
                              {casinoMetadata.fee_paid_by || 'N/A'}
                            </p>
                          </div>
                        </div>

                        {/* Blockchain Transaction */}
                        <div className="bg-purple-50 p-4 rounded-lg space-y-3">
                          <h4 className="font-semibold text-purple-900">
                            Blockchain Transaction
                          </h4>

                          <div>
                            <p className="text-xs text-purple-700">Transaction Hash</p>
                            <AddressDisplay
                              address={blockchain.tx_hash || ''}
                              type="hash"
                              showFull={true}
                              explorerUrl={
                                blockchain.tx_hash
                                  ? getBlockchainExplorerUrl(
                                      blockchain.blockchain,
                                      blockchain.tx_hash
                                    )
                                  : null
                              }
                              className="text-purple-900"
                            />
                          </div>

                          <div>
                            <p className="text-xs text-purple-700">Blockchain</p>
                            <p className="font-medium text-purple-900">
                              {getBlockchainDisplayName(blockchain.blockchain || '')}
                            </p>
                          </div>

                          <div>
                            <p className="text-xs text-purple-700">Type</p>
                            <p className="font-medium text-purple-900">
                              {blockchain.transaction_type || 'N/A'}
                            </p>
                          </div>

                          <div>
                            <p className="text-xs text-purple-700">Amount</p>
                            <p className="font-medium text-purple-900">
                              {Number(blockchain.amount) || 0} {blockchain.currency}
                              <span className="text-sm ml-2">
                                (
                                {formatUSD(
                                  estimateUSDValue(Number(blockchain.amount) || 0, blockchain.currency)
                                )}
                                )
                              </span>
                            </p>
                          </div>

                          <div>
                            <p className="text-xs text-purple-700">From Address</p>
                            <AddressDisplay
                              address={blockchain.from_address || ''}
                              type="address"
                              showFull={true}
                              explorerUrl={
                                blockchain.from_address
                                  ? getBlockchainExplorerUrl(
                                      blockchain.blockchain,
                                      blockchain.from_address
                                    )
                                  : null
                              }
                              className="text-purple-900"
                            />
                          </div>

                          <div>
                            <p className="text-xs text-purple-700">To Address</p>
                            <AddressDisplay
                              address={blockchain.to_address || ''}
                              type="address"
                              showFull={true}
                              explorerUrl={
                                blockchain.to_address
                                  ? getBlockchainExplorerUrl(
                                      blockchain.blockchain,
                                      blockchain.to_address
                                    )
                                  : null
                              }
                              className="text-purple-900"
                            />
                          </div>

                          <div>
                            <p className="text-xs text-purple-700">Status</p>
                            <p className="font-medium text-purple-900">
                              {blockchain.status || 'N/A'}
                            </p>
                          </div>

                          <div>
                            <p className="text-xs text-purple-700">Timestamp</p>
                            <p className="font-medium text-purple-900">
                              {formatDate(blockchain.timestamp)}
                            </p>
                          </div>

                          <div>
                            <p className="text-xs text-purple-700">Block Number</p>
                            <p className="font-medium text-purple-900">
                              {blockchain.block_number || 'N/A'}
                            </p>
                          </div>

                          <div>
                            <p className="text-xs text-purple-700">Gas Fee</p>
                            <p className="font-medium text-purple-900">
                              {blockchain.gas_fee || '0'} {blockchain.currency}
                            </p>
                          </div>

                          <div>
                            <p className="text-xs text-purple-700">Confirmations</p>
                            <p className="font-medium text-purple-900">
                              {blockchain.confirmations || '0'}
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Match Analysis */}
                    <div>
                      <h3 className="font-semibold text-gray-900 mb-2">Match Analysis</h3>
                      <div className="bg-gray-50 p-4 rounded-lg space-y-3">
                        {/* Amount Match */}
                        <div className="flex items-center justify-between">
                          <span className="text-sm text-gray-600">Amount Match:</span>
                          <span
                            className={`font-medium ${
                              amountComparison.isMatch
                                ? 'text-green-600'
                                : 'text-red-600'
                            }`}
                          >
                            {amountComparison.isMatch ? '✓ Match' : '✗ Mismatch'}{' '}
                            {amountComparison.difference > 0 &&
                              `(Diff: ${amountComparison.difference.toFixed(8)})`}
                          </span>
                        </div>

                        {/* Time Match */}
                        {timeDiff && (
                          <div className="flex items-center justify-between">
                            <span className="text-sm text-gray-600">Time Difference:</span>
                            <span
                              className={`font-medium ${
                                timeDiff.isMatch ? 'text-green-600' : 'text-yellow-600'
                              }`}
                            >
                              {timeDiff.isMatch ? '✓' : '⚠️'} {timeDiff.text}
                            </span>
                          </div>
                        )}

                        {/* Wallet Match */}
                        <div className="flex items-center justify-between">
                          <span className="text-sm text-gray-600">Wallet Match:</span>
                          <span
                            className={`font-medium ${
                              casino.wallet_address?.toLowerCase() ===
                                blockchain.to_address?.toLowerCase() ||
                              casino.wallet_address?.toLowerCase() ===
                                blockchain.from_address?.toLowerCase()
                                ? 'text-green-600'
                                : 'text-red-600'
                            }`}
                          >
                            {casino.wallet_address?.toLowerCase() ===
                              blockchain.to_address?.toLowerCase() ||
                            casino.wallet_address?.toLowerCase() ===
                              blockchain.from_address?.toLowerCase()
                              ? '✓ Match'
                              : '✗ Mismatch'}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Discrepancies */}
                    {discrepancies.length > 0 && (
                      <div>
                        <h3 className="font-semibold text-gray-900 mb-2">
                          Discrepancies
                        </h3>
                        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                          <ul className="list-disc list-inside space-y-1">
                            {discrepancies.map((disc: string, index: number) => (
                              <li key={index} className="text-sm text-red-800">
                                {disc}
                              </li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    )}
                  </div>
                )
              })()}
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  )
}
