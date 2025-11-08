'use client'

import { motion } from 'framer-motion'
import { LucideIcon } from 'lucide-react'
import CountUp from 'react-countup'
import { cn } from '@/lib/cn'

interface StatsCardProps {
  title: string
  value: number
  prefix?: string
  suffix?: string
  decimals?: number
  change?: number
  changeLabel?: string
  icon: LucideIcon
  iconGradient?: string
  className?: string
  delay?: number
}

export function StatsCard({
  title,
  value,
  prefix = '',
  suffix = '',
  decimals = 0,
  change,
  changeLabel = 'vs last month',
  icon: Icon,
  iconGradient = 'from-primary-500 to-violet-500',
  className,
  delay = 0,
}: StatsCardProps) {
  const isPositive = change && change > 0
  const isNegative = change && change < 0

  return (
    <motion.div
      className={cn('glass-card-hover p-6 group', className)}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay }}
      whileHover={{ y: -4, scale: 1.02 }}
    >
      {/* Header */}
      <div className="flex items-start justify-between mb-4">
        <p className="text-sm font-medium text-neutral-500 dark:text-neutral-400">
          {title}
        </p>
        <div className={cn('p-2 rounded-lg bg-gradient-to-br', iconGradient)}>
          <Icon className="w-5 h-5 text-white" />
        </div>
      </div>

      {/* Value */}
      <div className="space-y-2">
        <div className="text-3xl font-bold text-neutral-900 dark:text-white">
          {prefix}
          <CountUp end={value} duration={2} decimals={decimals} separator="," />
          {suffix}
        </div>

        {/* Change Indicator */}
        {change !== undefined && (
          <div className="flex items-center space-x-1 text-sm">
            <span
              className={cn(
                'font-medium',
                isPositive && 'text-success-500',
                isNegative && 'text-danger-500',
                !isPositive && !isNegative && 'text-neutral-500'
              )}
            >
              {isPositive && '+'}{change.toFixed(2)}%
            </span>
            <span className="text-neutral-500 dark:text-neutral-400">
              {changeLabel}
            </span>
          </div>
        )}
      </div>
    </motion.div>
  )
}
