import { useState, useEffect, useCallback } from 'react'
import { useAuth } from '@/lib/auth-context'

interface Portfolio {
  id: string
  fundName: string
  schemeCode: string
  investedAmount: number
  currentValue: number
  profitLoss: number
  profitLossPercentage: number
  units: number
  latestNAV: number
  dayChange: number
}

interface PortfolioSummary {
  totalInvestment: number
  totalCurrentValue: number
  totalProfitLoss: number
  totalProfitLossPercentage: number
  totalFunds: number
  bestPerformer: {
    fundName: string
    profitLossPercentage: number
  }
  worstPerformer: {
    fundName: string
    profitLossPercentage: number
  }
  avgReturn: number
}

interface UseRealTimePortfolioReturn {
  portfolios: Portfolio[]
  summary: PortfolioSummary
  loading: boolean
  error: string | null
  lastUpdated: Date | null
  refreshPortfolio: () => Promise<void>
  isLiveTracking: boolean
  startLiveTracking: () => void
  stopLiveTracking: () => void
}

export function useRealTimePortfolio(): UseRealTimePortfolioReturn {
  const { user } = useAuth()
  const [portfolios, setPortfolios] = useState<Portfolio[]>([])
  const [summary, setSummary] = useState<PortfolioSummary>({
    totalInvestment: 0,
    totalCurrentValue: 0,
    totalProfitLoss: 0,
    totalProfitLossPercentage: 0,
    totalFunds: 0,
    bestPerformer: { fundName: '', profitLossPercentage: 0 },
    worstPerformer: { fundName: '', profitLossPercentage: 0 },
    avgReturn: 0
  })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null)
  const [isLiveTracking, setIsLiveTracking] = useState(false)
  const [intervalId, setIntervalId] = useState<NodeJS.Timeout | null>(null)

  const fetchPortfolioData = useCallback(async (showLoading = true) => {
    if (!user) return

    try {
      if (showLoading) setLoading(true)
      setError(null)

      const response = await fetch(`/api/portfolio/live-tracking?userId=${user.uid}`)
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`)
      }

      const data = await response.json()
      
      setPortfolios(data.portfolios || [])
      setSummary(data.summary || summary)
      setLastUpdated(new Date(data.lastUpdated))
      
      console.log('✅ Portfolio data updated:', {
        funds: data.portfolios?.length || 0,
        totalValue: data.summary?.totalCurrentValue || 0
      })

    } catch (err) {
      console.error('Error fetching portfolio data:', err)
      setError(err instanceof Error ? err.message : 'Failed to fetch portfolio data')
    } finally {
      setLoading(false)
    }
  }, [user, summary])

  const refreshPortfolio = useCallback(async () => {
    if (!user) return

    try {
      // Trigger a refresh on the backend
      const response = await fetch('/api/portfolio/live-tracking', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          userId: user.uid,
          action: 'refresh'
        })
      })

      if (response.ok) {
        console.log('🔄 Portfolio refresh triggered')
        // Wait a moment then fetch updated data
        setTimeout(() => {
          fetchPortfolioData(false)
        }, 2000)
      }
    } catch (err) {
      console.error('Error refreshing portfolio:', err)
    }
  }, [user, fetchPortfolioData])

  const startLiveTracking = useCallback(() => {
    if (intervalId) return // Already tracking

    console.log('🟢 Starting live portfolio tracking...')
    setIsLiveTracking(true)

    // Fetch immediately
    fetchPortfolioData(false)

    // Set up periodic updates every 30 seconds
    const id = setInterval(() => {
      fetchPortfolioData(false)
    }, 30000)

    setIntervalId(id)
  }, [intervalId, fetchPortfolioData])

  const stopLiveTracking = useCallback(() => {
    if (intervalId) {
      console.log('🔴 Stopping live portfolio tracking...')
      clearInterval(intervalId)
      setIntervalId(null)
      setIsLiveTracking(false)
    }
  }, [intervalId])

  // Initial fetch
  useEffect(() => {
    if (user) {
      fetchPortfolioData()
    }
  }, [user, fetchPortfolioData])

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (intervalId) {
        clearInterval(intervalId)
      }
    }
  }, [intervalId])

  // Auto-start live tracking if user has portfolio
  useEffect(() => {
    if (portfolios.length > 0 && !isLiveTracking) {
      // Auto-start live tracking after initial load
      setTimeout(() => {
        startLiveTracking()
      }, 5000) // Start after 5 seconds
    }
  }, [portfolios.length, isLiveTracking, startLiveTracking])

  return {
    portfolios,
    summary,
    loading,
    error,
    lastUpdated,
    refreshPortfolio,
    isLiveTracking,
    startLiveTracking,
    stopLiveTracking
  }
}

// Hook for real-time mutual fund prices
export function useRealTimeFundPrices(fundCodes: string[]) {
  const [prices, setPrices] = useState<Record<string, {nav: number, change: number}>>({})
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null)

  useEffect(() => {
    if (fundCodes.length === 0) return

    const fetchPrices = async () => {
      try {
        const priceUpdates: Record<string, {nav: number, change: number}> = {}
        
        // Fetch current prices for all funds
        const promises = fundCodes.map(async (code) => {
          try {
            const response = await fetch(`/api/mutual-funds/${code}`)
            if (response.ok) {
              const data = await response.json()
              priceUpdates[code] = {
                nav: data.fund?.nav || 0,
                change: data.fund?.returns?.['1d'] || 0
              }
            }
          } catch (error) {
            console.error(`Error fetching price for ${code}:`, error)
          }
        })

        await Promise.all(promises)
        setPrices(priceUpdates)
        setLastUpdated(new Date())
        
      } catch (error) {
        console.error('Error fetching fund prices:', error)
      }
    }

    // Initial fetch
    fetchPrices()

    // Set up periodic updates every 1 minute
    const interval = setInterval(fetchPrices, 60000)

    return () => clearInterval(interval)
  }, [fundCodes])

  return { prices, lastUpdated }
}
