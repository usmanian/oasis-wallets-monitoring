'use client'

import { useEffect, useState } from 'react'
import { io } from 'socket.io-client'
import { DashboardLayout } from '@/components/layout/DashboardLayout'
import { StatsCards } from '@/components/dashboard/StatsCards'
import { TransactionTable } from '@/components/dashboard/TransactionTable'
import { AlertsList } from '@/components/dashboard/AlertsList'
import { ReconciliationChart } from '@/components/dashboard/ReconciliationChart'

export default function HomePage() {
  const [connected, setConnected] = useState(false)

  useEffect(() => {
    const socket = io(process.env.NEXT_PUBLIC_WS_URL || 'http://localhost:4000')

    socket.on('connect', () => {
      console.log('Connected to WebSocket')
      setConnected(true)
    })

    socket.on('disconnect', () => {
      console.log('Disconnected from WebSocket')
      setConnected(false)
    })

    socket.on('transaction:update', (data) => {
      console.log('Transaction update:', data)
    })

    socket.on('alert:new', (data) => {
      console.log('New alert:', data)
    })

    return () => {
      socket.disconnect()
    }
  }, [])

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex justify-between items-center">
          <h1 className="text-3xl font-bold text-neutral-900 dark:text-white">Dashboard</h1>
          <div className="flex items-center space-x-2 px-3 py-1.5 rounded-lg bg-white/80 dark:bg-neutral-900/80 backdrop-blur-xl border-2 border-neutral-300 dark:border-neutral-700">
            <div className={`w-2 h-2 rounded-full ${connected ? 'bg-green-500 animate-pulse' : 'bg-red-500'}`} />
            <span className="text-sm text-neutral-600 dark:text-neutral-300 font-medium">
              {connected ? 'Live' : 'Offline'}
            </span>
          </div>
        </div>

        {/* Stats Cards */}
        <StatsCards />

        {/* Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <ReconciliationChart />
          <AlertsList />
        </div>

        {/* Recent Transactions */}
        <TransactionTable />
      </div>
    </DashboardLayout>
  )
}
