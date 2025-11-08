'use client'

import { Search, X, Download } from 'lucide-react'

interface TransactionFiltersProps {
  searchTerm: string
  setSearchTerm: (value: string) => void
  startDate: string
  setStartDate: (value: string) => void
  endDate: string
  setEndDate: (value: string) => void
  filterCoin: string
  setFilterCoin: (value: string) => void
  filterPlatform: string
  setFilterPlatform: (value: string) => void
  filterStatus: string
  setFilterStatus: (value: string) => void
  onExport: () => void
  exporting: boolean
  resultCount: number
  totalCount: number
}

export function TransactionFilters({
  searchTerm,
  setSearchTerm,
  startDate,
  setStartDate,
  endDate,
  setEndDate,
  filterCoin,
  setFilterCoin,
  filterPlatform,
  setFilterPlatform,
  filterStatus,
  setFilterStatus,
  onExport,
  exporting,
  resultCount,
  totalCount,
}: TransactionFiltersProps) {
  const hasActiveFilters =
    searchTerm ||
    startDate ||
    endDate ||
    filterCoin !== 'all' ||
    filterPlatform !== 'all' ||
    filterStatus !== 'all'

  const clearFilters = () => {
    setSearchTerm('')
    setStartDate('')
    setEndDate('')
    setFilterCoin('all')
    setFilterPlatform('all')
    setFilterStatus('all')
  }

  return (
    <div className="glass-card p-6 space-y-4">
      {/* First Row: Search and Date Range */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Search */}
        <div className="lg:col-span-2">
          <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1">
            Search Player
          </label>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
            <input
              type="text"
              placeholder="Player ID, Username, Wallet Address..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="input w-full pl-10"
            />
          </div>
        </div>

        {/* Start Date */}
        <div>
          <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1">
            Start Date
          </label>
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="input w-full"
          />
        </div>

        {/* End Date */}
        <div>
          <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1">
            End Date
          </label>
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="input w-full"
          />
        </div>
      </div>

      {/* Second Row: Filters */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Coin Type Filter */}
        <div>
          <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1">
            Coin Type
          </label>
          <select
            value={filterCoin}
            onChange={(e) => setFilterCoin(e.target.value)}
            className="input w-full"
          >
            <option value="all">All Coins</option>
            <option value="BTC">Bitcoin (BTC)</option>
            <option value="ETH">Ethereum (ETH)</option>
            <option value="USDT">Tether (USDT)</option>
            <option value="USDC">USD Coin (USDC)</option>
            <option value="BNB">Binance Coin (BNB)</option>
            <option value="MATIC">Polygon (MATIC)</option>
            <option value="TRX">Tron (TRX)</option>
            <option value="AVAX">Avalanche (AVAX)</option>
            <option value="DAI">Dai (DAI)</option>
            <option value="BUSD">Binance USD (BUSD)</option>
          </select>
        </div>

        {/* Platform Filter */}
        <div>
          <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1">
            Platform
          </label>
          <select
            value={filterPlatform}
            onChange={(e) => setFilterPlatform(e.target.value)}
            className="input w-full"
          >
            <option value="all">All Platforms</option>
            <option value="casino">Casino</option>
            <option value="sportsbook">Sportsbook</option>
            <option value="poker">Poker</option>
            <option value="esports">Esports</option>
          </select>
        </div>

        {/* Status Filter */}
        <div>
          <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1">
            Status
          </label>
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

      {/* Bottom Row: Actions */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 pt-2">
        <p className="text-sm text-neutral-600 dark:text-neutral-400">
          Showing {resultCount.toLocaleString()} of {totalCount.toLocaleString()} transactions
        </p>
        <div className="flex items-center gap-3">
          {hasActiveFilters && (
            <button
              onClick={clearFilters}
              className="flex items-center gap-2 text-sm text-primary-600 hover:text-primary-700 dark:text-primary-400 dark:hover:text-primary-300 font-medium transition-colors"
            >
              <X className="w-4 h-4" />
              Clear Filters
            </button>
          )}
          <button
            onClick={onExport}
            disabled={exporting || resultCount === 0}
            className="btn btn-success flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Download className="w-4 h-4" />
            {exporting ? 'Exporting...' : 'Export CSV'}
          </button>
        </div>
      </div>
    </div>
  )
}
