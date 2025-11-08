'use client'

import { useState, useEffect } from 'react'
import { DashboardLayout } from '@/components/layout/DashboardLayout'
import { useQuery, useQueryClient, useMutation } from '@tanstack/react-query'
import { useWebSocket } from '@/hooks/useWebSocket'
import axios from 'axios'

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000'

export default function AlertsPage() {
  const queryClient = useQueryClient()
  const { isConnected, on, off } = useWebSocket()
  const [activeTab, setActiveTab] = useState<'active' | 'all'>('active')
  const [filterSeverity, setFilterSeverity] = useState<string>('all')
  const [filterType, setFilterType] = useState<string>('all')
  const [newAlertsCount, setNewAlertsCount] = useState(0)

  // Fetch alerts
  const { data: alertsData, isLoading } = useQuery({
    queryKey: ['alerts', activeTab, filterSeverity, filterType],
    queryFn: async () => {
      let url = `${API_URL}/api/v1/alerts`
      if (activeTab === 'active') {
        url += '/active'
      }
      const { data } = await axios.get(url)
      return data
    },
    refetchInterval: 30000,
  })

  // Acknowledge alert mutation
  const acknowledgeMutation = useMutation({
    mutationFn: async (id: string) => {
      await axios.patch(`${API_URL}/api/v1/alerts/${id}/acknowledge`)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['alerts'] })
    },
  })

  // Resolve alert mutation
  const resolveMutation = useMutation({
    mutationFn: async (id: string) => {
      await axios.patch(`${API_URL}/api/v1/alerts/${id}/resolve`)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['alerts'] })
    },
  })

  // WebSocket listener for new alerts
  useEffect(() => {
    const handleNewAlert = (alert: any) => {
      console.log('New alert received:', alert)
      setNewAlertsCount(prev => prev + 1)
      queryClient.invalidateQueries({ queryKey: ['alerts'] })

      // Reset counter after 5 seconds
      setTimeout(() => setNewAlertsCount(prev => Math.max(0, prev - 1)), 5000)
    }

    on('alert:new', handleNewAlert)

    return () => {
      off('alert:new', handleNewAlert)
    }
  }, [on, off, queryClient])

  // Filter alerts
  const filteredAlerts = alertsData?.filter((alert: any) => {
    const matchesSeverity = filterSeverity === 'all' || alert.severity === filterSeverity
    const matchesType = filterType === 'all' || alert.alert_type === filterType
    return matchesSeverity && matchesType
  }) || []

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'critical': return 'bg-red-100 text-red-800'
      case 'high': return 'bg-orange-100 text-orange-800'
      case 'medium': return 'bg-yellow-100 text-yellow-800'
      case 'low': return 'bg-blue-100 text-blue-800'
      default: return 'bg-gray-100 text-gray-800'
    }
  }

  const getTypeLabel = (type: string) => {
    const labels: any = {
      'large_transaction': 'Large Transaction',
      'reconciliation_mismatch': 'Reconciliation Mismatch',
      'missing_blockchain_tx': 'Missing Blockchain TX',
      'duplicate_transaction': 'Duplicate Transaction',
      'suspicious_activity': 'Suspicious Activity',
    }
    return labels[type] || type
  }

  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    return date.toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex justify-between items-center">
          <div className="flex items-center gap-4">
            <h1 className="text-3xl font-bold text-gray-900">Alerts</h1>
            {newAlertsCount > 0 && (
              <span className="px-3 py-1 text-sm font-medium bg-red-100 text-red-800 rounded-full animate-pulse">
                +{newAlertsCount} new
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            <div className={`w-2 h-2 rounded-full ${isConnected ? 'bg-green-500' : 'bg-red-500'}`} />
            <span className="text-sm text-gray-600">
              {isConnected ? 'Live' : 'Offline'}
            </span>
          </div>
        </div>

        {/* Tabs */}
        <div className="border-b border-gray-200">
          <nav className="flex space-x-8">
            <button
              onClick={() => setActiveTab('active')}
              className={`py-4 px-1 border-b-2 font-medium text-sm ${
                activeTab === 'active'
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              Active Alerts
              {activeTab === 'active' && alertsData && (
                <span className="ml-2 px-2 py-0.5 text-xs bg-blue-100 text-blue-800 rounded-full">
                  {filteredAlerts.length}
                </span>
              )}
            </button>
            <button
              onClick={() => setActiveTab('all')}
              className={`py-4 px-1 border-b-2 font-medium text-sm ${
                activeTab === 'all'
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              All Alerts
            </button>
          </nav>
        </div>

        {/* Filters */}
        <div className="bg-white p-4 rounded-lg shadow">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Severity Filter */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Severity</label>
              <select
                value={filterSeverity}
                onChange={(e) => setFilterSeverity(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="all">All Severities</option>
                <option value="critical">Critical</option>
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
            </div>

            {/* Type Filter */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Type</label>
              <select
                value={filterType}
                onChange={(e) => setFilterType(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="all">All Types</option>
                <option value="large_transaction">Large Transaction</option>
                <option value="reconciliation_mismatch">Reconciliation Mismatch</option>
                <option value="missing_blockchain_tx">Missing Blockchain TX</option>
                <option value="duplicate_transaction">Duplicate Transaction</option>
                <option value="suspicious_activity">Suspicious Activity</option>
              </select>
            </div>
          </div>
        </div>

        {/* Alerts Table */}
        <div className="bg-white rounded-lg shadow">
          {isLoading ? (
            <div className="p-8 text-center">
              <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-current border-r-transparent"></div>
              <p className="mt-2 text-gray-600">Loading alerts...</p>
            </div>
          ) : filteredAlerts.length === 0 ? (
            <div className="p-8 text-center text-gray-500">
              {activeTab === 'active' ? 'No active alerts' : 'No alerts found'}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Severity</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Type</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Title</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Message</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Timestamp</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {filteredAlerts.map((alert: any) => (
                    <tr key={alert.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 text-sm">
                        <span className={`px-2 py-1 rounded text-xs font-medium ${getSeverityColor(alert.severity)}`}>
                          {alert.severity.toUpperCase()}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-900">
                        {getTypeLabel(alert.alert_type)}
                      </td>
                      <td className="px-6 py-4 text-sm font-medium text-gray-900">
                        {alert.title}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-600 max-w-md truncate">
                        {alert.message}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-500">
                        {formatDate(alert.created_at)}
                      </td>
                      <td className="px-6 py-4 text-sm">
                        {alert.is_resolved ? (
                          <span className="px-2 py-1 rounded bg-green-100 text-green-800 text-xs">
                            Resolved
                          </span>
                        ) : alert.is_acknowledged ? (
                          <span className="px-2 py-1 rounded bg-yellow-100 text-yellow-800 text-xs">
                            Acknowledged
                          </span>
                        ) : (
                          <span className="px-2 py-1 rounded bg-red-100 text-red-800 text-xs">
                            Active
                          </span>
                        )}
                      </td>
                      <td className="px-6 py-4 text-sm">
                        <div className="flex gap-2">
                          {!alert.is_acknowledged && !alert.is_resolved && (
                            <button
                              onClick={() => acknowledgeMutation.mutate(alert.id)}
                              disabled={acknowledgeMutation.isPending}
                              className="px-3 py-1 text-xs font-medium text-blue-600 hover:text-blue-800 disabled:opacity-50"
                            >
                              Acknowledge
                            </button>
                          )}
                          {!alert.is_resolved && (
                            <button
                              onClick={() => resolveMutation.mutate(alert.id)}
                              disabled={resolveMutation.isPending}
                              className="px-3 py-1 text-xs font-medium text-green-600 hover:text-green-800 disabled:opacity-50"
                            >
                              Resolve
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  )
}
