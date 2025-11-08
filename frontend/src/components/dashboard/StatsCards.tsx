'use client'

import { useQuery } from '@tanstack/react-query'
import axios from 'axios'
import { StatsCard } from '@/components/ui/StatsCard'
import { Activity, CheckCircle2, XCircle, Clock } from 'lucide-react'

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000'

export function StatsCards() {
  const { data: stats } = useQuery({
    queryKey: ['reconciliation-stats'],
    queryFn: async () => {
      const { data } = await axios.get(`${API_URL}/api/v1/reconciliation/stats`)
      return data
    },
    refetchInterval: 30000, // Refresh every 30 seconds
  })

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
      <StatsCard
        title="Total Transactions"
        value={stats?.total || 0}
        icon={Activity}
        iconGradient="from-primary-500 to-cyan-500"
        delay={0}
      />

      <StatsCard
        title="Matched"
        value={stats?.matched || 0}
        icon={CheckCircle2}
        iconGradient="from-success-500 to-success-600"
        change={12.5}
        changeLabel="vs last period"
        delay={0.1}
      />

      <StatsCard
        title="Mismatched"
        value={stats?.mismatched || 0}
        icon={XCircle}
        iconGradient="from-danger-500 to-danger-600"
        change={-5.2}
        changeLabel="vs last period"
        delay={0.2}
      />

      <StatsCard
        title="Pending"
        value={stats?.pending || 0}
        icon={Clock}
        iconGradient="from-warning-500 to-warning-600"
        delay={0.3}
      />
    </div>
  )
}
