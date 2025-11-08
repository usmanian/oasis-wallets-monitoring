'use client'

import { useState, useRef } from 'react'
import { DashboardLayout } from '@/components/layout/DashboardLayout'
import axios from 'axios'

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000'

interface UploadResult {
  message: string
  filename: string
  size: number
  result: {
    success: number
    errors: number
    skipped: number
    total: number
  }
  errorDetails?: Array<{
    row: number
    error: string
    data: any
  }>
}

export default function UploadPage() {
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [uploading, setUploading] = useState(false)
  const [uploadResult, setUploadResult] = useState<UploadResult | null>(null)
  const [error, setError] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (file) {
      if (file.type !== 'text/csv' && !file.name.endsWith('.csv')) {
        setError('Please select a valid CSV file')
        setSelectedFile(null)
        return
      }
      setSelectedFile(file)
      setError(null)
      setUploadResult(null)
    }
  }

  const handleDragOver = (event: React.DragEvent) => {
    event.preventDefault()
  }

  const handleDrop = (event: React.DragEvent) => {
    event.preventDefault()
    const file = event.dataTransfer.files?.[0]
    if (file) {
      if (file.type !== 'text/csv' && !file.name.endsWith('.csv')) {
        setError('Please select a valid CSV file')
        return
      }
      setSelectedFile(file)
      setError(null)
      setUploadResult(null)
    }
  }

  const handleUpload = async () => {
    if (!selectedFile) return

    setUploading(true)
    setError(null)

    try {
      const formData = new FormData()
      formData.append('file', selectedFile)

      const { data } = await axios.post(`${API_URL}/api/v1/uploads/csv`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      })

      setUploadResult(data)
      setSelectedFile(null)
      if (fileInputRef.current) {
        fileInputRef.current.value = ''
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Upload failed. Please try again.')
    } finally {
      setUploading(false)
    }
  }

  const handleDownloadTemplate = async () => {
    try {
      const response = await axios.get(`${API_URL}/api/v1/uploads/csv/template`, {
        responseType: 'blob',
      })

      const url = window.URL.createObjectURL(new Blob([response.data]))
      const link = document.createElement('a')
      link.href = url
      link.setAttribute('download', 'transaction_template.csv')
      document.body.appendChild(link)
      link.click()
      link.remove()
    } catch (err) {
      setError('Failed to download template')
    }
  }

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return bytes + ' B'
    if (bytes < 1048576) return (bytes / 1024).toFixed(2) + ' KB'
    return (bytes / 1048576).toFixed(2) + ' MB'
  }

  return (
    <DashboardLayout>
      <div className="space-y-6 max-w-4xl">
        {/* Header */}
        <div className="flex justify-between items-center">
          <h1 className="text-3xl font-bold text-gray-900">Upload CSV Transactions</h1>
          <button
            onClick={handleDownloadTemplate}
            className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 flex items-center gap-2"
          >
            <span>📥</span>
            Download Template
          </button>
        </div>

        {/* Instructions */}
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <h3 className="text-sm font-semibold text-blue-900 mb-2">📋 Instructions</h3>
          <ul className="text-sm text-blue-800 space-y-1 list-disc list-inside">
            <li>Download the CSV template to see the correct format</li>
            <li>Fill in your transaction data following the template structure</li>
            <li>Required fields: player_id, transaction_type, amount, currency, wallet_address</li>
            <li>Optional fields: username, timestamp, tx_hash, status</li>
            <li>Transaction type must be either "deposit" or "withdrawal"</li>
            <li>Maximum file size: 10 MB</li>
          </ul>
        </div>

        {/* CSV Format Preview */}
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Expected CSV Format</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-sm border border-gray-300">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-2 border border-gray-300 text-left">player_id</th>
                  <th className="px-4 py-2 border border-gray-300 text-left">username</th>
                  <th className="px-4 py-2 border border-gray-300 text-left">transaction_type</th>
                  <th className="px-4 py-2 border border-gray-300 text-left">amount</th>
                  <th className="px-4 py-2 border border-gray-300 text-left">currency</th>
                  <th className="px-4 py-2 border border-gray-300 text-left">wallet_address</th>
                  <th className="px-4 py-2 border border-gray-300 text-left">timestamp</th>
                  <th className="px-4 py-2 border border-gray-300 text-left">tx_hash</th>
                  <th className="px-4 py-2 border border-gray-300 text-left">status</th>
                </tr>
              </thead>
              <tbody>
                <tr className="hover:bg-gray-50">
                  <td className="px-4 py-2 border border-gray-300 font-mono text-xs">PLAYER001</td>
                  <td className="px-4 py-2 border border-gray-300">john_doe</td>
                  <td className="px-4 py-2 border border-gray-300">deposit</td>
                  <td className="px-4 py-2 border border-gray-300">0.5</td>
                  <td className="px-4 py-2 border border-gray-300">ETH</td>
                  <td className="px-4 py-2 border border-gray-300 font-mono text-xs">0x742d35Cc...</td>
                  <td className="px-4 py-2 border border-gray-300 text-xs">2024-01-15T10:30:00Z</td>
                  <td className="px-4 py-2 border border-gray-300 font-mono text-xs">0xabc123...</td>
                  <td className="px-4 py-2 border border-gray-300">completed</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* File Upload Area */}
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Upload File</h3>

          <div
            onDragOver={handleDragOver}
            onDrop={handleDrop}
            className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center hover:border-blue-500 transition-colors cursor-pointer"
            onClick={() => fileInputRef.current?.click()}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv"
              onChange={handleFileSelect}
              className="hidden"
            />

            {selectedFile ? (
              <div className="space-y-2">
                <div className="text-4xl">📄</div>
                <p className="text-lg font-medium text-gray-900">{selectedFile.name}</p>
                <p className="text-sm text-gray-500">{formatFileSize(selectedFile.size)}</p>
                <button
                  onClick={(e) => {
                    e.stopPropagation()
                    setSelectedFile(null)
                    if (fileInputRef.current) {
                      fileInputRef.current.value = ''
                    }
                  }}
                  className="mt-2 text-sm text-red-600 hover:text-red-800"
                >
                  Remove file
                </button>
              </div>
            ) : (
              <div className="space-y-2">
                <div className="text-4xl">📤</div>
                <p className="text-lg font-medium text-gray-700">Drop CSV file here or click to browse</p>
                <p className="text-sm text-gray-500">Supports .csv files up to 10MB</p>
              </div>
            )}
          </div>

          {error && (
            <div className="mt-4 p-4 bg-red-50 border border-red-200 rounded-md">
              <p className="text-sm text-red-800">{error}</p>
            </div>
          )}

          <div className="mt-6 flex justify-end">
            <button
              onClick={handleUpload}
              disabled={!selectedFile || uploading}
              className="px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed flex items-center gap-2"
            >
              {uploading ? (
                <>
                  <div className="h-4 w-4 animate-spin rounded-full border-2 border-solid border-current border-r-transparent"></div>
                  Uploading...
                </>
              ) : (
                'Upload Transactions'
              )}
            </button>
          </div>
        </div>

        {/* Upload Results */}
        {uploadResult && (
          <div className="bg-white rounded-lg shadow p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Upload Results</h3>

            <div className="grid grid-cols-4 gap-4 mb-6">
              <div className="bg-gray-50 p-4 rounded-lg">
                <p className="text-sm text-gray-600 mb-1">Total Rows</p>
                <p className="text-2xl font-bold text-gray-900">{uploadResult.result.total}</p>
              </div>
              <div className="bg-green-50 p-4 rounded-lg">
                <p className="text-sm text-green-600 mb-1">Success</p>
                <p className="text-2xl font-bold text-green-700">{uploadResult.result.success}</p>
              </div>
              <div className="bg-yellow-50 p-4 rounded-lg">
                <p className="text-sm text-yellow-600 mb-1">Skipped</p>
                <p className="text-2xl font-bold text-yellow-700">{uploadResult.result.skipped}</p>
              </div>
              <div className="bg-red-50 p-4 rounded-lg">
                <p className="text-sm text-red-600 mb-1">Errors</p>
                <p className="text-2xl font-bold text-red-700">{uploadResult.result.errors}</p>
              </div>
            </div>

            {uploadResult.errorDetails && uploadResult.errorDetails.length > 0 && (
              <div>
                <h4 className="text-md font-semibold text-gray-900 mb-2">Error Details</h4>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Row</th>
                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Error</th>
                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Data</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">
                      {uploadResult.errorDetails.map((error, index) => (
                        <tr key={index} className="hover:bg-gray-50">
                          <td className="px-4 py-2 text-gray-900">{error.row}</td>
                          <td className="px-4 py-2 text-red-600">{error.error}</td>
                          <td className="px-4 py-2 text-gray-500 font-mono text-xs">
                            {JSON.stringify(error.data).substring(0, 100)}...
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {uploadResult.result.success > 0 && (
              <div className="mt-4 p-4 bg-green-50 border border-green-200 rounded-md">
                <p className="text-sm text-green-800">
                  ✅ Successfully imported {uploadResult.result.success} transaction(s). They are now being monitored and reconciled.
                </p>
              </div>
            )}
          </div>
        )}
      </div>
    </DashboardLayout>
  )
}
