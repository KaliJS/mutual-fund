/**
 * React Hook for Indian Market Data
 * Uses IndianAPI WebSocket service for real-time market data
 */

'use client'

import { useEffect, useRef, useState, useCallback } from 'react'
import { twelveMarketService } from '@/lib/twelve-websocket'
import type { MarketDataUpdate } from '@/lib/twelve-websocket'

export interface UseMarketDataReturn {
  data: MarketDataUpdate | null
  isConnected: boolean
  isReconnecting: boolean
  error: string | null
  lastUpdate: Date | null
  reconnect: () => void
  refresh: () => Promise<void>
}

export function useIndianMarketData(): UseMarketDataReturn {
  const [data, setData] = useState<MarketDataUpdate | null>(null)
  const [isConnected, setIsConnected] = useState(false)
  const [isReconnecting, setIsReconnecting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [lastUpdate, setLastUpdate] = useState<Date | null>(null)
  
  const mounted = useRef(true)
  const hasStarted = useRef(false)

  // Handle market data updates
  const handleMarketUpdate = useCallback((marketData: MarketDataUpdate) => {
    if (!mounted.current) return
    
    console.log('📊 Market data update received:', marketData.indices.length, 'indices')
    
    setData(marketData)
    setLastUpdate(new Date())
    setError(null)
    setIsConnected(true)
    setIsReconnecting(false)
  }, [])

  // Manual reconnect function
  const reconnect = useCallback(() => {
    console.log('🔄 Manual reconnect triggered')
    setIsReconnecting(true)
    setError(null)
    
    twelveMarketService.stop()
    setTimeout(() => {
      twelveMarketService.start()
    }, 1000)
  }, [])

  // Manual refresh function
  const refresh = useCallback(async () => {
    console.log('🔄 Manual refresh triggered')
    setError(null)
    
    try {
      await twelveMarketService.refresh()
    } catch (err) {
      console.error('❌ Manual refresh failed:', err)
      setError(err instanceof Error ? err.message : 'Refresh failed')
    }
  }, [])

  // Check connection status periodically
  useEffect(() => {
    const checkConnection = () => {
      if (!mounted.current) return
      
      const status = twelveMarketService.getConnectionStatus()
      
      if (!status.isConnected && status.reconnectAttempts > 0) {
        setIsReconnecting(true)
        setError(`Connection lost. Reconnection attempt ${status.reconnectAttempts}/5`)
      } else if (!status.isConnected) {
        setIsConnected(false)
        setError('Market data service offline')
      }
    }

    const interval = setInterval(checkConnection, 5000) // Check every 5 seconds
    
    return () => {
      clearInterval(interval)
    }
  }, [])

  // Initialize WebSocket connection
  useEffect(() => {
    if (hasStarted.current) return
    
    console.log('🚀 Initializing Indian Market Data hook...')
    hasStarted.current = true
    
    // Add listener
    twelveMarketService.addListener(handleMarketUpdate)
    
    // Start the service
    twelveMarketService.start()
    
    // Cleanup function
    return () => {
      console.log('🛑 Cleaning up Indian Market Data hook...')
      mounted.current = false
      twelveMarketService.removeListener(handleMarketUpdate)
      
      // Don't stop the service here as other components might be using it
      // The service manages its own lifecycle
    }
  }, [handleMarketUpdate])

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      mounted.current = false
    }
  }, [])

  return {
    data,
    isConnected,
    isReconnecting,
    error,
    lastUpdate,
    reconnect,
    refresh
  }
}

// Export for backward compatibility
export const useMarketData = useIndianMarketData
export default useIndianMarketData
