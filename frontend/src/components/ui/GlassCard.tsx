'use client'

import { motion, HTMLMotionProps } from 'framer-motion'
import { cn } from '@/lib/cn'
import { ReactNode } from 'react'

interface GlassCardProps extends Omit<HTMLMotionProps<'div'>, 'children'> {
  children: ReactNode
  hover?: boolean
  aurora?: boolean
  className?: string
}

export function GlassCard({
  children,
  hover = false,
  aurora = false,
  className,
  ...props
}: GlassCardProps) {
  return (
    <motion.div
      className={cn(
        'glass-card',
        hover && 'glass-card-hover',
        aurora && 'aurora-border group',
        className
      )}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      {...props}
    >
      {children}
    </motion.div>
  )
}
