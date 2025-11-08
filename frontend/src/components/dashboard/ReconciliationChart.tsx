'use client'

import { GlassCard } from '@/components/ui/GlassCard'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts'

const mockData = [
  { name: 'Mon', matched: 45, mismatched: 5, pending: 3 },
  { name: 'Tue', matched: 52, mismatched: 3, pending: 5 },
  { name: 'Wed', matched: 48, mismatched: 7, pending: 2 },
  { name: 'Thu', matched: 61, mismatched: 4, pending: 4 },
  { name: 'Fri', matched: 55, mismatched: 6, pending: 6 },
  { name: 'Sat', matched: 42, mismatched: 2, pending: 3 },
  { name: 'Sun', matched: 38, mismatched: 3, pending: 2 },
]

export function ReconciliationChart() {
  return (
    <GlassCard className="p-6" hover>
      <h2 className="text-lg font-semibold text-neutral-900 dark:text-white mb-4">
        Reconciliation Overview
      </h2>
      <ResponsiveContainer width="100%" height={300}>
        <BarChart data={mockData}>
          <CartesianGrid strokeDasharray="3 3" stroke="#374151" opacity={0.2} />
          <XAxis
            dataKey="name"
            stroke="#9ca3af"
            style={{ fontSize: '12px' }}
          />
          <YAxis
            stroke="#9ca3af"
            style={{ fontSize: '12px' }}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: 'rgba(17, 24, 39, 0.95)',
              border: '1px solid rgba(75, 85, 99, 0.3)',
              borderRadius: '12px',
              backdropFilter: 'blur(8px)',
            }}
            labelStyle={{ color: '#fff' }}
          />
          <Legend />
          <Bar dataKey="matched" fill="#22c55e" radius={[8, 8, 0, 0]} />
          <Bar dataKey="mismatched" fill="#ef4444" radius={[8, 8, 0, 0]} />
          <Bar dataKey="pending" fill="#f59e0b" radius={[8, 8, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </GlassCard>
  )
}
