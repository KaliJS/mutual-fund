'use client'

import { useEffect, useRef, useState, useCallback } from 'react'

export interface MarketIndex {
  name: string
  symbol: string
  value: number
  change: number
  changePercentage: number
  lastUpdated: string
}

export interface MarketDataUpdate {
  indices: MarketIndex[]
  chartData: { time: string; nifty: number; sensex: number }[]
  timestamp: string
}

export function useMarketDataFree() {
  const [data, setData] = useState<MarketDataUpdate | null>(null)
  const [isConnected, setIsConnected] = useState(false)
  const [isReconnecting, setIsReconnecting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [lastUpdate, setLastUpdate] = useState<Date | null>(null)
  const timer = useRef<NodeJS.Timeout | null>(null)

  const fetchAll = useCallback(async () => {
    try {
      const [indicesRes, trendingRes] = await Promise.all([
        fetch('/api/market/indices'),
        fetch('/api/market/trending')
      ])
      if (!indicesRes.ok) throw new Error('Indices fetch failed')
      if (!trendingRes.ok) throw new Error('Trending fetch failed')
      const indicesJson = await indicesRes.json()
      const trendingJson = await trendingRes.json()

      const indices = indicesJson.indices || []
      const chartData = generateChart(indices)
      setData({ indices, chartData, timestamp: new Date().toISOString() })
      setIsConnected(true)
      setIsReconnecting(false)
      setError(null)
      setLastUpdate(new Date())
    } catch (e: any) {
      setError(e.message)
      setIsConnected(false)
    }
  }, [])

  useEffect(() => {
    fetchAll()
    timer.current = setInterval(fetchAll, 30000)
    return () => {
      if (timer.current) clearInterval(timer.current)
    }
  }, [fetchAll])

  const reconnect = () => {
    setIsReconnecting(true)
    fetchAll().finally(() => setIsReconnecting(false))
  }

  const refresh = async () => {
    await fetchAll()
  }

  return { data, isConnected, isReconnecting, error, lastUpdate, reconnect, refresh }
}

function generateChart(indices: MarketIndex[]) {
  const now = new Date()
  const nifty = indices.find(i => i.symbol?.includes('^NSEI') || i.symbol?.includes('NSEI'))?.value || 18500
  const sensex = indices.find(i => i.symbol?.includes('^BSESN') || i.symbol?.includes('BSESN'))?.value || 62000
  const points: { time: string; nifty: number; sensex: number }[] = []
  for (let i = 6; i >= 0; i--) {
    const t = new Date(now.getTime() - i * 30 * 60 * 1000)
    const label = t.toLocaleTimeString('en-IN', { hour12: false, hour: '2-digit', minute: '2-digit' })
    const variation = (Math.random() - 0.5) * 0.4
    points.push({ time: label, nifty: nifty * (1 + variation / 100), sensex: sensex * (1 + variation / 100) })
  }
  return points
}

export default useMarketDataFree


