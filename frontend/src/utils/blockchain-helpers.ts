/**
 * Blockchain Helper Functions
 * Utilities for working with blockchain data, explorer URLs, and time calculations
 */

/**
 * Get blockchain explorer URL for a transaction
 */
export function getBlockchainExplorerUrl(
  blockchain: string,
  txHash: string
): string {
  const explorers: Record<string, string> = {
    ethereum: `https://etherscan.io/tx/${txHash}`,
    bsc: `https://bscscan.com/tx/${txHash}`,
    polygon: `https://polygonscan.com/tx/${txHash}`,
    avalanche: `https://snowtrace.io/tx/${txHash}`,
    tron: `https://tronscan.org/#/transaction/${txHash}`,
  }

  return explorers[blockchain.toLowerCase()] || '#'
}

/**
 * Get blockchain explorer URL for an address
 */
export function getAddressExplorerUrl(
  blockchain: string,
  address: string
): string {
  const explorers: Record<string, string> = {
    ethereum: `https://etherscan.io/address/${address}`,
    bsc: `https://bscscan.com/address/${address}`,
    polygon: `https://polygonscan.com/address/${address}`,
    avalanche: `https://snowtrace.io/address/${address}`,
    tron: `https://tronscan.org/#/address/${address}`,
  }

  return explorers[blockchain.toLowerCase()] || '#'
}

/**
 * Calculate time difference between two dates
 * Returns a human-readable string like "2h 15m" or "45s"
 */
export function formatTimeDifference(date1: string | Date, date2: string | Date): {
  text: string
  milliseconds: number
  isMatch: boolean
} {
  const d1 = new Date(date1).getTime()
  const d2 = new Date(date2).getTime()
  const diff = Math.abs(d1 - d2)

  const seconds = Math.floor(diff / 1000)
  const minutes = Math.floor(seconds / 60)
  const hours = Math.floor(minutes / 60)
  const days = Math.floor(hours / 24)

  let text = ''
  if (days > 0) {
    text = `${days}d ${hours % 24}h`
  } else if (hours > 0) {
    text = `${hours}h ${minutes % 60}m`
  } else if (minutes > 0) {
    text = `${minutes}m ${seconds % 60}s`
  } else {
    text = `${seconds}s`
  }

  // Consider it a match if within 60 minutes (3600000 ms)
  const isMatch = diff <= 3600000

  return {
    text,
    milliseconds: diff,
    isMatch,
  }
}

/**
 * Format a date to a readable string
 */
export function formatDate(dateString: string | Date): string {
  if (!dateString) return 'N/A'
  const date = new Date(dateString)
  return date.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  })
}

/**
 * Format a date to separate date and time
 */
export function formatDateTime(dateString: string | Date): {
  date: string
  time: string
} {
  if (!dateString) return { date: 'N/A', time: 'N/A' }
  const date = new Date(dateString)

  return {
    date: date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    }),
    time: date.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    }),
  }
}

/**
 * Truncate an address or hash for display
 */
export function truncateAddress(
  address: string,
  startChars: number = 8,
  endChars: number = 6
): string {
  if (!address) return ''
  if (address.length <= startChars + endChars) return address

  return `${address.substring(0, startChars)}...${address.substring(
    address.length - endChars
  )}`
}

/**
 * Compare amounts and return match status
 */
export function compareAmounts(
  amount1: number,
  amount2: number,
  tolerance: number = 0.01 // 1% tolerance
): {
  isMatch: boolean
  difference: number
  percentageDiff: number
} {
  const diff = Math.abs(amount1 - amount2)
  const percentageDiff = amount1 > 0 ? (diff / amount1) * 100 : 100

  return {
    isMatch: percentageDiff <= tolerance * 100,
    difference: diff,
    percentageDiff,
  }
}

/**
 * Get currency symbol or abbreviation
 */
export function getCurrencySymbol(currency: string): string {
  const symbols: Record<string, string> = {
    ETH: 'ETH',
    BTC: 'BTC',
    BNB: 'BNB',
    USDT: 'USDT',
    USDC: 'USDC',
    MATIC: 'MATIC',
    AVAX: 'AVAX',
    TRX: 'TRX',
  }

  return symbols[currency.toUpperCase()] || currency
}

/**
 * Estimate USD value (placeholder - should be replaced with actual rate lookup)
 */
export function estimateUSDValue(amount: number, currency: string): number {
  // Placeholder rates - in production, fetch from API
  const rates: Record<string, number> = {
    ETH: 2000,
    BTC: 40000,
    BNB: 300,
    USDT: 1,
    USDC: 1,
    MATIC: 0.8,
    AVAX: 20,
    TRX: 0.1,
  }

  const rate = rates[currency.toUpperCase()] || 0
  return amount * rate
}

/**
 * Format USD amount with proper decimals
 */
export function formatUSD(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount)
}

/**
 * Get match status icon and color based on score
 */
export function getMatchStatusIcon(score: number): {
  icon: string
  color: string
  label: string
} {
  if (score >= 90) {
    return { icon: '✅', color: 'text-green-600', label: 'Matched' }
  } else if (score >= 60) {
    return { icon: '⚠️', color: 'text-yellow-600', label: 'Review' }
  } else {
    return { icon: '❌', color: 'text-red-600', label: 'Mismatch' }
  }
}

/**
 * Parse discrepancies JSON string safely
 */
export function parseDiscrepancies(discrepanciesString: string | null): string[] {
  if (!discrepanciesString) return []

  try {
    const parsed = JSON.parse(discrepanciesString)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

/**
 * Get blockchain display name
 */
export function getBlockchainDisplayName(blockchain: string): string {
  const names: Record<string, string> = {
    ethereum: 'Ethereum',
    bsc: 'BSC',
    polygon: 'Polygon',
    avalanche: 'Avalanche',
    tron: 'Tron',
  }

  return names[blockchain.toLowerCase()] || blockchain
}
