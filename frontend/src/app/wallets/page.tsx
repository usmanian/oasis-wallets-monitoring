'use client'

import { useState } from 'react'
import { DashboardLayout } from '@/components/layout/DashboardLayout'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Copy, X, Plus } from 'lucide-react'
import axios from 'axios'

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000'

export default function WalletsPage() {
  const queryClient = useQueryClient()
  const [showAddModal, setShowAddModal] = useState(false)
  const [searchTerm, setSearchTerm] = useState('')
  const [filterBlockchain, setFilterBlockchain] = useState<string>('all')
  const [filterCurrency, setFilterCurrency] = useState<string>('all')
  const [filterStatus, setFilterStatus] = useState<string>('all')

  // Form state for new wallet
  const [newWallet, setNewWallet] = useState({
    player_id: '',
    wallet_address: '',
    currency: 'ETH',
    label: '',
  })

  // Fetch wallets
  const { data: walletsData, isLoading } = useQuery({
    queryKey: ['wallets'],
    queryFn: async () => {
      const { data } = await axios.get(`${API_URL}/api/v1/wallets`)
      return data
    },
    refetchInterval: 30000,
  })

  // Add wallet mutation
  const addWalletMutation = useMutation({
    mutationFn: async (wallet: typeof newWallet) => {
      const response = await axios.post(`${API_URL}/api/v1/wallets`, {
        ...wallet,
        is_active: true,
      })
      return response.data
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['wallets'] })
      setShowAddModal(false)
      setNewWallet({
        player_id: '',
        wallet_address: '',
        currency: 'ETH',
        label: '',
      })

      // Show detection result notification
      if (data?.detectionMethod) {
        console.log('Network detection result:', {
          blockchain: data.wallet.blockchain,
          method: data.detectionMethod,
          confidence: data.confidence,
          alternatives: data.alternativeNetworks
        })
      }
    },
  })

  const handleAddWallet = (e: React.FormEvent) => {
    e.preventDefault()
    addWalletMutation.mutate(newWallet)
  }

  // Filter wallets
  const filteredWallets = walletsData?.filter((wallet: any) => {
    const matchesSearch =
      wallet.wallet_address?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      wallet.player_id?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      wallet.label?.toLowerCase().includes(searchTerm.toLowerCase())

    const matchesBlockchain = filterBlockchain === 'all' || wallet.blockchain === filterBlockchain
    const matchesCurrency = filterCurrency === 'all' || wallet.currency === filterCurrency
    const matchesStatus = filterStatus === 'all' || (filterStatus === 'active' ? wallet.is_active : !wallet.is_active)

    return matchesSearch && matchesBlockchain && matchesCurrency && matchesStatus
  }) || []

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text)
  }

  const formatDate = (dateString: string) => {
    if (!dateString) return 'N/A'
    const date = new Date(dateString)
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    })
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex justify-between items-center">
          <h1 className="text-3xl font-bold text-neutral-900 dark:text-white">Wallets</h1>
          <button
            onClick={() => setShowAddModal(true)}
            className="btn btn-primary flex items-center gap-2"
          >
            <Plus className="w-4 h-4" />
            Add New Wallet
          </button>
        </div>

        {/* Filters */}
        <div className="glass-card p-6 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {/* Search */}
            <div>
              <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1">Search</label>
              <input
                type="text"
                placeholder="Wallet address, Player ID..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="input w-full"
              />
            </div>

            {/* Blockchain Filter */}
            <div>
              <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1">Blockchain</label>
              <select
                value={filterBlockchain}
                onChange={(e) => setFilterBlockchain(e.target.value)}
                className="input w-full"
              >
                <option value="all">All Blockchains</option>
                <option value="ethereum">Ethereum</option>
                <option value="bitcoin">Bitcoin</option>
                <option value="bsc">BSC</option>
                <option value="polygon">Polygon</option>
                <option value="avalanche">Avalanche</option>
                <option value="arbitrum">Arbitrum</option>
                <option value="optimism">Optimism</option>
                <option value="base">Base</option>
                <option value="tron">Tron</option>
              </select>
            </div>

            {/* Currency Filter */}
            <div>
              <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1">Currency</label>
              <select
                value={filterCurrency}
                onChange={(e) => setFilterCurrency(e.target.value)}
                className="input w-full"
              >
                <option value="all">All Currencies</option>
                <option value="ETH">ETH</option>
                <option value="BTC">BTC</option>
                <option value="BNB">BNB</option>
                <option value="USDT">USDT</option>
                <option value="USDC">USDC</option>
                <option value="MATIC">MATIC</option>
                <option value="AVAX">AVAX</option>
                <option value="TRX">TRX</option>
                <option value="DAI">DAI</option>
                <option value="BUSD">BUSD</option>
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
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>
          </div>

          <div className="flex justify-between items-center">
            <p className="text-sm text-neutral-600 dark:text-neutral-400">
              Showing {filteredWallets.length} of {walletsData?.length || 0} wallets
            </p>
          </div>
        </div>

        {/* Wallets Table */}
        <div className="glass-card overflow-hidden">
          <div className="overflow-x-auto">
            {isLoading ? (
              <div className="p-8 text-center">
                <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-current border-r-transparent"></div>
                <p className="mt-2 text-neutral-600 dark:text-neutral-400">Loading wallets...</p>
              </div>
            ) : filteredWallets.length === 0 ? (
              <div className="p-8 text-center text-neutral-500 dark:text-neutral-400">
                No wallets found
              </div>
            ) : (
              <table className="table-container">
                <thead>
                  <tr>
                    <th className="table-header">Wallet Address</th>
                    <th className="table-header">Player ID</th>
                    <th className="table-header">Blockchain</th>
                    <th className="table-header">Currency</th>
                    <th className="table-header">Label</th>
                    <th className="table-header">Status</th>
                    <th className="table-header">Created</th>
                    <th className="table-header">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredWallets.map((wallet: any) => (
                    <tr key={wallet.id} className="table-row">
                      <td className="px-6 py-4 text-sm font-mono text-neutral-900 dark:text-white">
                        <div className="flex items-center gap-2">
                          <span>{wallet.wallet_address?.substring(0, 12)}...</span>
                          <button
                            onClick={() => copyToClipboard(wallet.wallet_address)}
                            className="text-primary-600 hover:text-primary-700 dark:text-primary-400 dark:hover:text-primary-300 transition-colors"
                            title="Copy address"
                          >
                            <Copy className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-sm text-neutral-900 dark:text-white">{wallet.player_id || 'N/A'}</td>
                      <td className="px-6 py-4 text-sm">
                        <span className="badge badge-primary">
                          {wallet.blockchain}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-sm font-medium text-neutral-900 dark:text-white">{wallet.currency}</td>
                      <td className="px-6 py-4 text-sm text-neutral-600 dark:text-neutral-400">{wallet.label || '-'}</td>
                      <td className="px-6 py-4 text-sm">
                        <span className={wallet.is_active ? 'badge badge-success' : 'badge badge-neutral'}>
                          {wallet.is_active ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-sm text-neutral-500 dark:text-neutral-400">
                        {formatDate(wallet.created_at)}
                      </td>
                      <td className="px-6 py-4 text-sm">
                        <button className="text-primary-600 hover:text-primary-700 dark:text-primary-400 dark:hover:text-primary-300 font-medium transition-colors">
                          View Details
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>

        {/* Add Wallet Modal */}
        {showAddModal && (
          <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50">
            <div className="glass-strong rounded-xl p-6 max-w-md w-full mx-4">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-xl font-bold text-neutral-900 dark:text-white">Add New Wallet</h2>
                <button
                  onClick={() => setShowAddModal(false)}
                  className="text-neutral-400 hover:text-neutral-600 dark:text-neutral-500 dark:hover:text-neutral-300 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleAddWallet} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1">Player ID *</label>
                  <input
                    type="text"
                    required
                    value={newWallet.player_id}
                    onChange={(e) => setNewWallet({ ...newWallet, player_id: e.target.value })}
                    className="input w-full"
                    placeholder="PLAYER001"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1">Wallet Address *</label>
                  <input
                    type="text"
                    required
                    value={newWallet.wallet_address}
                    onChange={(e) => setNewWallet({ ...newWallet, wallet_address: e.target.value })}
                    className="input w-full font-mono text-xs"
                    placeholder="0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1">Currency *</label>
                  <select
                    required
                    value={newWallet.currency}
                    onChange={(e) => setNewWallet({ ...newWallet, currency: e.target.value })}
                    className="input w-full"
                  >
                    <option value="ETH">ETH - Ethereum</option>
                    <option value="BTC">BTC - Bitcoin</option>
                    <option value="BNB">BNB - BNB Smart Chain</option>
                    <option value="USDT">USDT - Tether (Multi-chain)</option>
                    <option value="USDC">USDC - USD Coin (Multi-chain)</option>
                    <option value="MATIC">MATIC - Polygon</option>
                    <option value="AVAX">AVAX - Avalanche</option>
                    <option value="TRX">TRX - Tron</option>
                    <option value="DAI">DAI - Dai Stablecoin</option>
                    <option value="BUSD">BUSD - Binance USD</option>
                  </select>
                  <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
                    Blockchain network will be automatically detected based on wallet address format
                  </p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1">Label (Optional)</label>
                  <input
                    type="text"
                    value={newWallet.label}
                    onChange={(e) => setNewWallet({ ...newWallet, label: e.target.value })}
                    className="input w-full"
                    placeholder="VIP Player Wallet"
                  />
                </div>

                <div className="flex gap-3 pt-4">
                  <button
                    type="button"
                    onClick={() => setShowAddModal(false)}
                    className="btn btn-secondary flex-1"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={addWalletMutation.isPending}
                    className="btn btn-primary flex-1"
                  >
                    {addWalletMutation.isPending ? 'Adding...' : 'Add Wallet'}
                  </button>
                </div>

                {addWalletMutation.isError && (
                  <div className="p-3 bg-danger-50/80 dark:bg-danger-900/20 border border-danger-200/50 dark:border-danger-800/50 rounded-md backdrop-blur-xl">
                    <p className="text-sm text-danger-800 dark:text-danger-300">Failed to add wallet. Please try again.</p>
                  </div>
                )}
              </form>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  )
}
