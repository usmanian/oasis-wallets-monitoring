'use client'

import { useQuery } from '@tanstack/react-query'
import axios from 'axios'
import { GlassCard } from '@/components/ui/GlassCard'
import { AlertTriangle, AlertCircle, Info } from 'lucide-react'
import { motion } from 'framer-motion'
import { cn } from '@/lib/cn'

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000'

export function AlertsList() {
  const { data } = useQuery({
    queryKey: ['active-alerts'],
    queryFn: async () => {
      const { data } = await axios.get(`${API_URL}/api/v1/alerts/active`)
      return data
    },
    refetchInterval: 10000,
  })

  const getSeverityConfig = (severity: string) => {
    switch (severity) {
      case 'critical':
        return {
          icon: AlertTriangle,
          color: 'text-danger-500',
          bgColor: 'bg-danger-50/80 dark:bg-danger-900/20',
          borderColor: 'border-danger-300 dark:border-danger-700',
          dotColor: 'bg-danger-500',
        }
      case 'high':
        return {
          icon: AlertCircle,
          color: 'text-warning-500',
          bgColor: 'bg-warning-50/80 dark:bg-warning-900/20',
          borderColor: 'border-warning-300 dark:border-warning-700',
          dotColor: 'bg-warning-500',
        }
      case 'medium':
        return {
          icon: AlertCircle,
          color: 'text-yellow-500',
          bgColor: 'bg-yellow-50/80 dark:bg-yellow-900/20',
          borderColor: 'border-yellow-300 dark:border-yellow-700',
          dotColor: 'bg-yellow-500',
        }
      default:
        return {
          icon: Info,
          color: 'text-primary-500',
          bgColor: 'bg-primary-50/80 dark:bg-primary-900/20',
          borderColor: 'border-primary-300 dark:border-primary-700',
          dotColor: 'bg-primary-500',
        }
    }
  }

  return (
    <GlassCard className="p-6" hover>
      <h2 className="text-lg font-semibold text-neutral-900 dark:text-white mb-4">
        Active Alerts
      </h2>
      <div className="space-y-3">
        {(!data || data.length === 0) ? (
          <div className="text-center py-8">
            <p className="text-sm text-neutral-500 dark:text-neutral-400">
              No active alerts
            </p>
          </div>
        ) : (
          data.slice(0, 5).map((alert: any, index: number) => {
            const config = getSeverityConfig(alert.severity)
            const Icon = config.icon

            return (
              <motion.div
                key={alert.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.3, delay: index * 0.05 }}
                className={cn(
                  'flex items-start space-x-3 p-3 rounded-lg border-2 backdrop-blur-xl',
                  config.bgColor,
                  config.borderColor
                )}
              >
                <Icon className={cn('w-5 h-5 mt-0.5 flex-shrink-0', config.color)} />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-neutral-900 dark:text-white">
                    {alert.title}
                  </p>
                  <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1 truncate">
                    {alert.message}
                  </p>
                </div>
                <div className={cn('w-2 h-2 rounded-full flex-shrink-0 mt-2', config.dotColor)} />
              </motion.div>
            )
          })
        )}
      </div>
    </GlassCard>
  )
}
