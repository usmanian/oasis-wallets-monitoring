'use client'

import { StatsCard } from '@/components/ui/StatsCard'
import { ArrowDownCircle, ArrowUpCircle, TrendingUp, Hash } from 'lucide-react'

interface PlayerMonitoringStatsProps {
  stats: {
    totalDeposits: number
    totalWithdrawals: number
    netFlow: number
    depositCount: number
    withdrawalCount: number
    depositsByPlatform?: Record<string, number>
    withdrawalsByPlatform?: Record<string, number>
    depositsByCoin?: Record<string, number>
    withdrawalsByCoin?: Record<string, number>
  }
}

export function PlayerMonitoringStats({ stats }: PlayerMonitoringStatsProps) {
  return (
    <div className="space-y-6">
      {/* Main Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatsCard
          title="Total Deposits"
          value={stats.totalDeposits}
          prefix="$"
          decimals={2}
          icon={ArrowDownCircle}
          iconGradient="from-success-500 to-emerald-500"
          delay={0}
        />
        <StatsCard
          title="Total Withdrawals"
          value={stats.totalWithdrawals}
          prefix="$"
          decimals={2}
          icon={ArrowUpCircle}
          iconGradient="from-danger-500 to-rose-500"
          delay={0.1}
        />
        <StatsCard
          title="Net Flow"
          value={stats.netFlow}
          prefix={stats.netFlow >= 0 ? '+$' : '-$'}
          decimals={2}
          icon={TrendingUp}
          iconGradient={
            stats.netFlow >= 0
              ? 'from-success-500 to-emerald-500'
              : 'from-danger-500 to-rose-500'
          }
          delay={0.2}
        />
        <StatsCard
          title="Total Transactions"
          value={stats.depositCount + stats.withdrawalCount}
          icon={Hash}
          iconGradient="from-primary-500 to-violet-500"
          delay={0.3}
        />
      </div>

      {/* Breakdowns */}
      {(stats.depositsByPlatform || stats.withdrawalsByPlatform || stats.depositsByCoin || stats.withdrawalsByCoin) && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Platform Breakdown */}
          {(stats.depositsByPlatform || stats.withdrawalsByPlatform) && (
            <div className="glass-card p-6">
              <h3 className="text-lg font-semibold text-neutral-900 dark:text-white mb-4">
                By Platform
              </h3>
              <div className="space-y-3">
                {Object.entries({
                  ...stats.depositsByPlatform,
                  ...stats.withdrawalsByPlatform,
                }).map(([platform, _], idx) => {
                  const deposits = stats.depositsByPlatform?.[platform] || 0
                  const withdrawals = stats.withdrawalsByPlatform?.[platform] || 0
                  const total = deposits + withdrawals

                  return (
                    <div key={platform} className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="w-2 h-2 rounded-full bg-primary-500" />
                        <span className="text-sm font-medium text-neutral-700 dark:text-neutral-300">
                          {platform}
                        </span>
                      </div>
                      <div className="flex items-center gap-4 text-sm">
                        <span className="text-success-600 dark:text-success-400">
                          +${deposits.toFixed(2)}
                        </span>
                        <span className="text-danger-600 dark:text-danger-400">
                          -${withdrawals.toFixed(2)}
                        </span>
                        <span className="font-semibold text-neutral-900 dark:text-white min-w-[80px] text-right">
                          ${total.toFixed(2)}
                        </span>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          {/* Coin Type Breakdown */}
          {(stats.depositsByCoin || stats.withdrawalsByCoin) && (
            <div className="glass-card p-6">
              <h3 className="text-lg font-semibold text-neutral-900 dark:text-white mb-4">
                By Coin Type
              </h3>
              <div className="space-y-3">
                {Object.entries({
                  ...stats.depositsByCoin,
                  ...stats.withdrawalsByCoin,
                }).map(([coin, _]) => {
                  const deposits = stats.depositsByCoin?.[coin] || 0
                  const withdrawals = stats.withdrawalsByCoin?.[coin] || 0
                  const total = deposits + withdrawals

                  return (
                    <div key={coin} className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="w-2 h-2 rounded-full bg-violet-500" />
                        <span className="text-sm font-medium text-neutral-700 dark:text-neutral-300">
                          {coin}
                        </span>
                      </div>
                      <div className="flex items-center gap-4 text-sm">
                        <span className="text-success-600 dark:text-success-400">
                          +${deposits.toFixed(2)}
                        </span>
                        <span className="text-danger-600 dark:text-danger-400">
                          -${withdrawals.toFixed(2)}
                        </span>
                        <span className="font-semibold text-neutral-900 dark:text-white min-w-[80px] text-right">
                          ${total.toFixed(2)}
                        </span>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
