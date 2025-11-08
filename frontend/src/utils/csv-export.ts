/**
 * CSV Export Utility
 * Exports reconciliation data to CSV format with full transaction details
 */

import { estimateUSDValue, formatDate, parseDiscrepancies } from './blockchain-helpers'

/**
 * Escape CSV field value
 */
function escapeCSVField(value: any): string {
  if (value === null || value === undefined) return ''

  const stringValue = String(value)

  // If contains comma, newline, or double quote, wrap in quotes and escape quotes
  if (
    stringValue.includes(',') ||
    stringValue.includes('\n') ||
    stringValue.includes('"')
  ) {
    return `"${stringValue.replace(/"/g, '""')}"`
  }

  return stringValue
}

/**
 * Convert reconciliation data to CSV format
 */
export function exportReconciliationToCSV(data: any[]): void {
  if (!data || data.length === 0) {
    alert('No data to export')
    return
  }

  // Define CSV headers
  const headers = [
    // Match Information
    'Match Status',
    'Match Score',
    'Reconciled At',

    // Player Information
    'Player ID',
    'Player Username',

    // Casino Transaction
    'Casino TX ID',
    'Casino TX Type',
    'Casino Amount',
    'Casino Currency',
    'Casino Amount (USD)',
    'Casino Wallet Address',
    'Casino Status',
    'Casino Timestamp',
    'Casino Gas Fee',
    'Casino Gas Fee (USD)',
    'Casino Fee Paid By',

    // Blockchain Transaction
    'Blockchain TX Hash',
    'Blockchain',
    'Blockchain Type',
    'Blockchain Amount',
    'Blockchain Currency',
    'Blockchain Amount (USD)',
    'Blockchain From Address',
    'Blockchain To Address',
    'Blockchain Status',
    'Blockchain Timestamp',
    'Blockchain Gas Fee',
    'Blockchain Gas Fee (USD)',
    'Blockchain Confirmations',

    // Comparison
    'Amount Match',
    'Amount Difference',
    'Time Difference (seconds)',
    'Wallet Match',

    // Discrepancies
    'Discrepancies',
    'Discrepancy Count',

    // Metadata
    'Created At',
  ]

  // Convert data to CSV rows
  const rows = data.map((result) => {
    const casino = result.casinoTransaction || {}
    const blockchain = result.blockchainTransaction || {}
    const player = casino.player || {}

    // Parse metadata
    const casinoMetadata = casino.metadata ? JSON.parse(casino.metadata) : {}
    const blockchainMetadata = blockchain.metadata
      ? JSON.parse(blockchain.metadata)
      : {}

    // Calculate USD values
    const casinoUSD = estimateUSDValue(casino.amount || 0, casino.currency || 'USD')
    const blockchainUSD = estimateUSDValue(
      blockchain.amount || 0,
      blockchain.currency || 'USD'
    )
    const casinoGasFeeUSD = estimateUSDValue(
      casinoMetadata.gas_fee || 0,
      casino.currency || 'USD'
    )
    const blockchainGasFeeUSD = estimateUSDValue(
      blockchain.gas_fee || 0,
      blockchain.currency || 'USD'
    )

    // Calculate differences
    const amountDiff = Math.abs((casino.amount || 0) - (blockchain.amount || 0))
    const timeDiff = casino.timestamp && blockchain.timestamp
      ? Math.abs(
          new Date(casino.timestamp).getTime() -
          new Date(blockchain.timestamp).getTime()
        ) / 1000
      : null

    // Check matches
    const amountMatch =
      casino.amount && blockchain.amount
        ? Math.abs(casino.amount - blockchain.amount) < 0.01
        : false
    const walletMatch =
      casino.wallet_address?.toLowerCase() === blockchain.to_address?.toLowerCase() ||
      casino.wallet_address?.toLowerCase() === blockchain.from_address?.toLowerCase()

    // Parse discrepancies
    const discrepancies = parseDiscrepancies(result.discrepancies)

    return [
      // Match Information
      result.status || '',
      result.match_score || '',
      formatDate(result.reconciled_at || result.created_at),

      // Player Information
      casino.player_id || '',
      player.username || '',

      // Casino Transaction
      casino.id || '',
      casino.transaction_type || '',
      casino.amount || '',
      casino.currency || '',
      casinoUSD.toFixed(2),
      casino.wallet_address || '', // FULL 42-char address
      casino.status || '',
      formatDate(casino.timestamp),
      casinoMetadata.gas_fee || '',
      casinoGasFeeUSD.toFixed(2),
      casinoMetadata.fee_paid_by || '',

      // Blockchain Transaction
      blockchain.tx_hash || '', // FULL 66-char hash
      blockchain.blockchain || '',
      blockchain.transaction_type || '',
      blockchain.amount || '',
      blockchain.currency || '',
      blockchainUSD.toFixed(2),
      blockchain.from_address || '', // FULL 42-char address
      blockchain.to_address || '', // FULL 42-char address
      blockchain.status || '',
      formatDate(blockchain.timestamp),
      blockchain.gas_fee || '',
      blockchainGasFeeUSD.toFixed(2),
      blockchain.confirmations || '',

      // Comparison
      amountMatch ? 'Yes' : 'No',
      amountDiff.toFixed(8),
      timeDiff !== null ? timeDiff.toFixed(0) : '',
      walletMatch ? 'Yes' : 'No',

      // Discrepancies
      discrepancies.join('; '),
      discrepancies.length,

      // Metadata
      formatDate(result.created_at),
    ]
  })

  // Combine headers and rows
  const csvContent = [
    headers.map(escapeCSVField).join(','),
    ...rows.map((row) => row.map(escapeCSVField).join(',')),
  ].join('\n')

  // Create and download file
  const timestamp = new Date()
    .toISOString()
    .replace(/[:.]/g, '-')
    .substring(0, 19)
  const filename = `reconciliation_report_${timestamp}.csv`

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
  const link = document.createElement('a')

  if (navigator.msSaveBlob) {
    // IE 10+
    navigator.msSaveBlob(blob, filename)
  } else {
    const url = URL.createObjectURL(blob)
    link.href = url
    link.download = filename
    link.style.display = 'none'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  }
}

/**
 * Export transaction data to CSV
 */
export function exportTransactionsToCSV(
  data: any[],
  type: 'casino' | 'blockchain'
): void {
  if (!data || data.length === 0) {
    alert('No data to export')
    return
  }

  let headers: string[] = []
  let rows: any[][] = []

  if (type === 'casino') {
    headers = [
      'Transaction ID',
      'Player ID',
      'Username',
      'Type',
      'Amount',
      'Currency',
      'Amount (USD)',
      'Wallet Address',
      'Status',
      'Timestamp',
      'Gas Fee',
      'Gas Fee (USD)',
      'Fee Paid By',
      'Created At',
    ]

    rows = data.map((tx) => {
      const player = tx.player || {}
      const metadata = tx.metadata ? JSON.parse(tx.metadata) : {}
      const usdValue = estimateUSDValue(tx.amount || 0, tx.currency || 'USD')
      const gasFeeUSD = estimateUSDValue(metadata.gas_fee || 0, tx.currency || 'USD')

      return [
        tx.id || '',
        tx.player_id || '',
        player.username || '',
        tx.transaction_type || '',
        tx.amount || '',
        tx.currency || '',
        usdValue.toFixed(2),
        tx.wallet_address || '',
        tx.status || '',
        formatDate(tx.timestamp),
        metadata.gas_fee || '',
        gasFeeUSD.toFixed(2),
        metadata.fee_paid_by || '',
        formatDate(tx.created_at),
      ]
    })
  } else {
    headers = [
      'Transaction Hash',
      'Blockchain',
      'Type',
      'Amount',
      'Currency',
      'Amount (USD)',
      'From Address',
      'To Address',
      'Status',
      'Timestamp',
      'Block Number',
      'Gas Fee',
      'Gas Fee (USD)',
      'Confirmations',
      'Created At',
    ]

    rows = data.map((tx) => {
      const usdValue = estimateUSDValue(tx.amount || 0, tx.currency || 'USD')
      const gasFeeUSD = estimateUSDValue(tx.gas_fee || 0, tx.currency || 'USD')

      return [
        tx.tx_hash || '',
        tx.blockchain || '',
        tx.transaction_type || '',
        tx.amount || '',
        tx.currency || '',
        usdValue.toFixed(2),
        tx.from_address || '',
        tx.to_address || '',
        tx.status || '',
        formatDate(tx.timestamp),
        tx.block_number || '',
        tx.gas_fee || '',
        gasFeeUSD.toFixed(2),
        tx.confirmations || '',
        formatDate(tx.created_at),
      ]
    })
  }

  // Combine headers and rows
  const csvContent = [
    headers.map(escapeCSVField).join(','),
    ...rows.map((row) => row.map(escapeCSVField).join(',')),
  ].join('\n')

  // Create and download file
  const timestamp = new Date()
    .toISOString()
    .replace(/[:.]/g, '-')
    .substring(0, 19)
  const filename = `${type}_transactions_${timestamp}.csv`

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
  const link = document.createElement('a')

  if (navigator.msSaveBlob) {
    navigator.msSaveBlob(blob, filename)
  } else {
    const url = URL.createObjectURL(blob)
    link.href = url
    link.download = filename
    link.style.display = 'none'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  }
}

/**
 * Export player monitoring data to CSV
 */
export function exportPlayerMonitoringToCSV(
  data: any[],
  options?: { startDate?: string; endDate?: string }
): void {
  if (!data || data.length === 0) {
    alert('No data to export')
    return
  }

  // Define CSV headers with all comprehensive fields
  const headers = [
    'Transaction ID',
    'Date',
    'Time',
    'Type',
    'Player ID',
    'Username',
    'Amount',
    'Currency',
    'Amount (USD)',
    'Balance Before',
    'Balance After',
    'Gas Fee',
    'Gas Fee (USD)',
    'Gas Fee Paid By',
    'Wallet Address',
    'Platform',
    'Game',
    'Status',
    'Payment Method',
    'Reference ID',
  ]

  // Convert data to CSV rows
  const rows = data.map((tx) => {
    return [
      tx.id || '',
      formatDate(tx.timestamp).split(' ')[0] || '',
      formatDate(tx.timestamp).split(' ')[1] || '',
      tx.transaction_type || '',
      tx.player_id || '',
      tx.username || '',
      tx.amount || '',
      tx.currency || '',
      (tx.usd_value || 0).toFixed(2),
      tx.balance_before !== undefined ? tx.balance_before.toFixed(2) : '',
      tx.balance_after !== undefined ? tx.balance_after.toFixed(2) : '',
      tx.gas_fee !== undefined ? tx.gas_fee.toFixed(6) : '',
      tx.gas_fee_usd !== undefined ? tx.gas_fee_usd.toFixed(2) : '',
      tx.gas_fee_paid_by || '',
      tx.wallet_address || '',
      tx.platform || '',
      tx.game || '',
      tx.status || '',
      tx.payment_method || '',
      tx.reference_id || '',
    ]
  })

  // Combine headers and rows
  const csvContent = [
    headers.map(escapeCSVField).join(','),
    ...rows.map((row) => row.map(escapeCSVField).join(',')),
  ].join('\n')

  // Create and download file
  const timestamp = new Date()
    .toISOString()
    .replace(/[:.]/g, '-')
    .substring(0, 19)

  let filename = `player_monitoring_${timestamp}.csv`
  if (options?.startDate && options?.endDate) {
    filename = `player_monitoring_${options.startDate}_to_${options.endDate}.csv`
  } else if (options?.startDate) {
    filename = `player_monitoring_from_${options.startDate}.csv`
  }

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
  const link = document.createElement('a')

  if (navigator.msSaveBlob) {
    navigator.msSaveBlob(blob, filename)
  } else {
    const url = URL.createObjectURL(blob)
    link.href = url
    link.download = filename
    link.style.display = 'none'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  }
}
