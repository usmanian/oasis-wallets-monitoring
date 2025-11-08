'use client'

import { useState } from 'react'

interface AddressDisplayProps {
  address: string
  type?: 'hash' | 'address'
  showFull?: boolean
  explorerUrl?: string | null
  className?: string
}

export function AddressDisplay({
  address,
  type = 'address',
  showFull = false,
  explorerUrl = null,
  className = '',
}: AddressDisplayProps) {
  const [copied, setCopied] = useState(false)
  const [showTooltip, setShowTooltip] = useState(false)

  const truncateAddress = (addr: string) => {
    if (!addr) return ''
    if (showFull) return addr

    // For transaction hashes (66 chars), show first 10 and last 8
    if (type === 'hash' && addr.length === 66) {
      return `${addr.substring(0, 10)}...${addr.substring(58)}`
    }

    // For wallet addresses (42 chars), show first 8 and last 6
    if (type === 'address' && addr.length === 42) {
      return `${addr.substring(0, 8)}...${addr.substring(36)}`
    }

    // Fallback for other lengths
    return `${addr.substring(0, 8)}...${addr.substring(addr.length - 6)}`
  }

  const handleCopy = async (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()

    try {
      await navigator.clipboard.writeText(address)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch (err) {
      console.error('Failed to copy:', err)
    }
  }

  const displayAddress = truncateAddress(address)

  if (showFull) {
    // Full display mode (for modals)
    return (
      <div className={`font-mono text-sm break-all ${className}`}>
        {explorerUrl ? (
          <a
            href={explorerUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-blue-600 hover:text-blue-800 underline"
          >
            {address}
          </a>
        ) : (
          <span>{address}</span>
        )}
        <button
          onClick={handleCopy}
          className="ml-2 text-gray-500 hover:text-gray-700 text-xs"
          title="Copy full address"
        >
          {copied ? '✓ Copied!' : '📋 Copy'}
        </button>
      </div>
    )
  }

  // Truncated display mode (for tables)
  return (
    <div className={`relative inline-flex items-center gap-1 ${className}`}>
      <div
        className="relative"
        onMouseEnter={() => setShowTooltip(true)}
        onMouseLeave={() => setShowTooltip(false)}
      >
        {explorerUrl ? (
          <a
            href={explorerUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="font-mono text-xs text-blue-600 hover:text-blue-800"
          >
            {displayAddress}
          </a>
        ) : (
          <span className="font-mono text-xs">{displayAddress}</span>
        )}

        {/* Tooltip with full address */}
        {showTooltip && (
          <div className="absolute bottom-full left-0 mb-2 z-50 w-max max-w-md">
            <div className="bg-gray-900 text-white text-xs rounded py-2 px-3 shadow-lg">
              <div className="font-mono break-all">{address}</div>
              <div className="absolute bottom-0 left-4 transform translate-y-1/2 rotate-45 w-2 h-2 bg-gray-900"></div>
            </div>
          </div>
        )}
      </div>

      <button
        onClick={handleCopy}
        className="text-gray-400 hover:text-gray-600 transition-colors"
        title="Copy full address"
      >
        {copied ? (
          <span className="text-green-600 text-xs">✓</span>
        ) : (
          <span className="text-xs">📋</span>
        )}
      </button>
    </div>
  )
}
