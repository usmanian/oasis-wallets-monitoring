'use client'

import { ArrowDownCircle, ArrowUpCircle, Copy, ExternalLink } from 'lucide-react'
import { useState } from 'react'

interface Transaction {
  id: string
  player_id: string
  username: string
  transaction_type: 'deposit' | 'withdrawal'
  amount: number
  currency: string
  usd_value: number
  wallet_address: string
  status: string
  timestamp: string
  balance_before?: number
  balance_after?: number
  gas_fee?: number
  gas_fee_usd?: number
  gas_fee_paid_by?: 'player' | 'platform'
  payment_method?: string
  reference_id?: string
  platform?: string
  game?: string
}

interface SideBySideTransactionTablesProps {
  deposits: Transaction[]
  withdrawals: Transaction[]
  isLoading: boolean
}

function TransactionRow({ tx }: { tx: Transaction }) {
  const [copiedField, setCopiedField] = useState<string | null>(null)

  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    return date.toLocaleDateString('en-US', { month: '2-digit', day: '2-digit', year: 'numeric' })
  }

  const formatTime = (dateString: string) => {
    const date = new Date(dateString)
    return date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false })
  }

  const copyToClipboard = (text: string, field: string) => {
    navigator.clipboard.writeText(text)
    setCopiedField(field)
    setTimeout(() => setCopiedField(null), 2000)
  }

  return (
    <tr className="table-row">
      {/* Date/Time */}
      <td className="px-4 py-3 text-xs">
        <div className="text-neutral-900 dark:text-white">{formatDate(tx.timestamp)}</div>
        <div className="text-neutral-500 dark:text-neutral-400">{formatTime(tx.timestamp)}</div>
      </td>

      {/* Player Info */}
      <td className="px-4 py-3 text-xs">
        <div className="text-neutral-900 dark:text-white font-medium">{tx.username}</div>
        <div className="text-neutral-500 dark:text-neutral-400">{tx.player_id}</div>
      </td>

      {/* Amount */}
      <td className="px-4 py-3 text-xs">
        <div className="font-semibold text-neutral-900 dark:text-white">
          {parseFloat(String(tx.amount)).toFixed(4)} {tx.currency}
        </div>
        <div className="text-success-600 dark:text-success-400">
          ${tx.usd_value.toFixed(2)} USD
        </div>
      </td>

      {/* Balance */}
      <td className="px-4 py-3 text-xs">
        {tx.balance_before !== undefined && tx.balance_after !== undefined ? (
          <>
            <div className="text-neutral-600 dark:text-neutral-400">
              Before: {tx.balance_before.toFixed(2)}
            </div>
            <div className="text-neutral-900 dark:text-white font-medium">
              After: {tx.balance_after.toFixed(2)}
            </div>
          </>
        ) : (
          <span className="text-neutral-400">N/A</span>
        )}
      </td>

      {/* Gas Fee */}
      <td className="px-4 py-3 text-xs">
        {tx.gas_fee !== undefined ? (
          <>
            <div className="text-neutral-900 dark:text-white">
              {tx.gas_fee.toFixed(6)} {tx.currency}
            </div>
            <div className="text-neutral-500 dark:text-neutral-400">
              ${(tx.gas_fee_usd || 0).toFixed(2)} USD
            </div>
            <div className="mt-1">
              <span
                className={
                  tx.gas_fee_paid_by === 'platform'
                    ? 'badge badge-success'
                    : 'badge badge-warning'
                }
              >
                {tx.gas_fee_paid_by === 'platform' ? 'Platform' : 'Player'}
              </span>
            </div>
          </>
        ) : (
          <span className="text-neutral-400">N/A</span>
        )}
      </td>

      {/* Wallet */}
      <td className="px-4 py-3 text-xs">
        <div className="flex items-center gap-1">
          <span className="font-mono text-neutral-600 dark:text-neutral-400">
            {tx.wallet_address?.substring(0, 6)}...{tx.wallet_address?.substring(tx.wallet_address.length - 4)}
          </span>
          <button
            onClick={() => copyToClipboard(tx.wallet_address, `wallet-${tx.id}`)}
            className="p-1 hover:bg-neutral-200 dark:hover:bg-neutral-700 rounded transition-colors"
            title="Copy full address"
          >
            {copiedField === `wallet-${tx.id}` ? (
              <span className="text-success-500 text-[10px]">✓</span>
            ) : (
              <Copy className="w-3 h-3 text-neutral-400" />
            )}
          </button>
        </div>
      </td>

      {/* Platform/Game */}
      <td className="px-4 py-3 text-xs">
        {tx.platform && (
          <div className="badge badge-primary mb-1">{tx.platform}</div>
        )}
        {tx.game && (
          <div className="text-neutral-600 dark:text-neutral-400">{tx.game}</div>
        )}
        {!tx.platform && !tx.game && <span className="text-neutral-400">N/A</span>}
      </td>

      {/* Status & Method */}
      <td className="px-4 py-3 text-xs">
        <div className="mb-1">
          <span
            className={`badge ${
              tx.status === 'completed'
                ? 'badge-success'
                : tx.status === 'pending'
                ? 'badge-warning'
                : tx.status === 'failed'
                ? 'badge-danger'
                : 'badge-primary'
            }`}
          >
            {tx.status}
          </span>
        </div>
        {tx.payment_method && (
          <div className="text-neutral-600 dark:text-neutral-400">{tx.payment_method}</div>
        )}
      </td>

      {/* Reference */}
      <td className="px-4 py-3 text-xs">
        {tx.reference_id ? (
          <div className="flex items-center gap-1">
            <span className="font-mono text-neutral-600 dark:text-neutral-400">
              {tx.reference_id.substring(0, 8)}...
            </span>
            <button
              onClick={() => copyToClipboard(tx.reference_id!, `ref-${tx.id}`)}
              className="p-1 hover:bg-neutral-200 dark:hover:bg-neutral-700 rounded transition-colors"
              title="Copy reference ID"
            >
              {copiedField === `ref-${tx.id}` ? (
                <span className="text-success-500 text-[10px]">✓</span>
              ) : (
                <Copy className="w-3 h-3 text-neutral-400" />
              )}
            </button>
          </div>
        ) : (
          <span className="text-neutral-400">N/A</span>
        )}
      </td>
    </tr>
  )
}

export function SideBySideTransactionTables({
  deposits,
  withdrawals,
  isLoading,
}: SideBySideTransactionTablesProps) {
  if (isLoading) {
    return (
      <div className="glass-card p-8">
        <div className="text-center">
          <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-current border-r-transparent"></div>
          <p className="mt-2 text-neutral-600 dark:text-neutral-400">Loading transactions...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Deposits Table */}
      <div className="glass-card overflow-hidden">
        <div className="px-6 py-4 bg-success-500/10 dark:bg-success-500/20 border-b border-success-500/30">
          <div className="flex items-center gap-2">
            <ArrowDownCircle className="w-5 h-5 text-success-600 dark:text-success-400" />
            <h3 className="text-lg font-semibold text-success-900 dark:text-success-100">
              Deposits ({deposits.length})
            </h3>
          </div>
        </div>
        <div className="overflow-x-auto" style={{ maxHeight: '600px', overflowY: 'auto' }}>
          {deposits.length === 0 ? (
            <div className="p-8 text-center text-neutral-500 dark:text-neutral-400">
              No deposits found
            </div>
          ) : (
            <table className="table-container">
              <thead className="sticky top-0 bg-neutral-50 dark:bg-neutral-900 z-10">
                <tr>
                  <th className="table-header text-xs">Date/Time</th>
                  <th className="table-header text-xs">Player</th>
                  <th className="table-header text-xs">Amount</th>
                  <th className="table-header text-xs">Balance</th>
                  <th className="table-header text-xs">Gas Fee</th>
                  <th className="table-header text-xs">Wallet</th>
                  <th className="table-header text-xs">Platform</th>
                  <th className="table-header text-xs">Status</th>
                  <th className="table-header text-xs">Ref</th>
                </tr>
              </thead>
              <tbody>
                {deposits.map((tx) => (
                  <TransactionRow key={tx.id} tx={tx} />
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Withdrawals Table */}
      <div className="glass-card overflow-hidden">
        <div className="px-6 py-4 bg-danger-500/10 dark:bg-danger-500/20 border-b border-danger-500/30">
          <div className="flex items-center gap-2">
            <ArrowUpCircle className="w-5 h-5 text-danger-600 dark:text-danger-400" />
            <h3 className="text-lg font-semibold text-danger-900 dark:text-danger-100">
              Withdrawals ({withdrawals.length})
            </h3>
          </div>
        </div>
        <div className="overflow-x-auto" style={{ maxHeight: '600px', overflowY: 'auto' }}>
          {withdrawals.length === 0 ? (
            <div className="p-8 text-center text-neutral-500 dark:text-neutral-400">
              No withdrawals found
            </div>
          ) : (
            <table className="table-container">
              <thead className="sticky top-0 bg-neutral-50 dark:bg-neutral-900 z-10">
                <tr>
                  <th className="table-header text-xs">Date/Time</th>
                  <th className="table-header text-xs">Player</th>
                  <th className="table-header text-xs">Amount</th>
                  <th className="table-header text-xs">Balance</th>
                  <th className="table-header text-xs">Gas Fee</th>
                  <th className="table-header text-xs">Wallet</th>
                  <th className="table-header text-xs">Platform</th>
                  <th className="table-header text-xs">Status</th>
                  <th className="table-header text-xs">Ref</th>
                </tr>
              </thead>
              <tbody>
                {withdrawals.map((tx) => (
                  <TransactionRow key={tx.id} tx={tx} />
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  )
}
