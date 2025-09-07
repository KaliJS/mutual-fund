import { db } from './firebase'
import { doc, onSnapshot, collection, query, where, updateDoc } from 'firebase/firestore'

export class NAVTracker {
  private listeners: Map<string, () => void> = new Map()

  // Subscribe to portfolio NAV updates
  subscribeToPortfolioUpdates(userId: string, callback: (portfolio: any[]) => void) {
    const q = query(
      collection(db, 'portfolios'),
      where('userId', '==', userId),
      where('status', '==', 'active')
    )

    const unsubscribe = onSnapshot(q, async (snapshot) => {
      const portfolios = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }))

      // Update current values with latest NAVs
      const updatedPortfolios = await Promise.all(
        portfolios.map(async (portfolio: any) => {
          try {
            // In a real implementation, you would fetch the latest NAV from an API
            const latestNAV = await this.fetchLatestNAV(portfolio.schemeCode)
            const currentValue = portfolio.units * latestNAV
            const profitLoss = currentValue - portfolio.investedAmount
            const profitLossPercentage = (profitLoss / portfolio.investedAmount) * 100

            // Update the portfolio document with new values
            await updateDoc(doc(db, 'portfolios', portfolio.id), {
              currentValue,
              profitLoss,
              profitLossPercentage,
              updatedAt: new Date()
            })

            return {
              ...portfolio,
              currentValue,
              profitLoss,
              profitLossPercentage,
              latestNAV
            }
          } catch (error) {
            console.error(`Error updating NAV for ${portfolio.fundName}:`, error)
            return portfolio
          }
        })
      )

      callback(updatedPortfolios)
    })

    this.listeners.set(userId, unsubscribe)
    return unsubscribe
  }

  // Mock function to simulate fetching latest NAV
  private async fetchLatestNAV(schemeCode: string): Promise<number> {
    // In a real implementation, this would call a mutual fund API
    // For demo purposes, we'll simulate some price movement
    const mockNAVs: Record<string, number> = {
      '120503': 157.42 + (Math.random() - 0.5) * 2, // SBI Small Cap
      '120505': 89.34 + (Math.random() - 0.5) * 1.5,  // ICICI Bluechip
      '120507': 76.89 + (Math.random() - 0.5) * 2.5,  // Axis Midcap
      '120509': 34.56 + (Math.random() - 0.5) * 1,    // HDFC Balanced
      '120511': 112.45 + (Math.random() - 0.5) * 2    // Mirae Large Cap
    }

    return mockNAVs[schemeCode] || 100 + (Math.random() - 0.5) * 5
  }

  // Fetch market data (Sensex, Nifty)
  async fetchMarketData() {
    // Mock market data - in real implementation, fetch from market data API
    const sensexBase = 65000
    const niftyBase = 19500

    const sensexChange = (Math.random() - 0.5) * 500
    const niftyChange = (Math.random() - 0.5) * 150

    return {
      sensex: sensexBase + sensexChange,
      nifty: niftyBase + niftyChange,
      sensexChange,
      niftyChange,
      sensexChangePercent: (sensexChange / sensexBase) * 100,
      niftyChangePercent: (niftyChange / niftyBase) * 100,
      lastUpdated: new Date()
    }
  }

  // Subscribe to fund price updates
  subscribeToFundUpdates(fundIds: string[], callback: (updates: any[]) => void) {
    // Simulate real-time fund updates
    const interval = setInterval(async () => {
      const updates = await Promise.all(
        fundIds.map(async (fundId) => {
          const latestNAV = await this.fetchLatestNAV(fundId)
          return {
            fundId,
            nav: latestNAV,
            timestamp: new Date()
          }
        })
      )
      
      callback(updates)
    }, 30000) // Update every 30 seconds

    return () => clearInterval(interval)
  }

  // Cleanup all listeners
  unsubscribeAll() {
    this.listeners.forEach((unsubscribe) => {
      unsubscribe()
    })
    this.listeners.clear()
  }

  // Get historical data for charts
  async getHistoricalData(fundId: string, period: string = '1y') {
    // Mock historical data generation
    const periods: Record<string, number> = {
      '1w': 7,
      '1m': 30,
      '3m': 90,
      '6m': 180,
      '1y': 365,
      '3y': 1095,
      '5y': 1825
    }

    const days = periods[period] || 365
    const data = []
    const today = new Date()
    const baseNAV = 100

    for (let i = days; i >= 0; i--) {
      const date = new Date(today)
      date.setDate(date.getDate() - i)
      
      // Generate some realistic variation
      const trend = (days - i) / days * 0.2 // Overall upward trend
      const volatility = (Math.random() - 0.5) * 0.1 // Daily volatility
      const seasonal = Math.sin((i / 30) * Math.PI) * 0.05 // Monthly cycles
      
      const nav = baseNAV * (1 + trend + volatility + seasonal)
      
      data.push({
        date: date.toISOString().split('T')[0],
        nav: Math.max(nav, 10), // Ensure NAV doesn't go too low
        volume: Math.floor(Math.random() * 1000000) + 100000
      })
    }

    return data
  }

  // Calculate portfolio performance metrics
  calculatePortfolioMetrics(portfolios: any[]) {
    const totalInvestment = portfolios.reduce((sum, p) => sum + p.investedAmount, 0)
    const totalCurrentValue = portfolios.reduce((sum, p) => sum + p.currentValue, 0)
    const totalProfitLoss = totalCurrentValue - totalInvestment
    const totalProfitLossPercentage = totalInvestment > 0 ? (totalProfitLoss / totalInvestment) * 100 : 0

    // Calculate XIRR (Extended Internal Rate of Return)
    const xirr = this.calculateXIRR(portfolios)

    // Calculate Sharpe ratio (simplified)
    const returns = portfolios.map(p => p.profitLossPercentage)
    const avgReturn = returns.reduce((sum, r) => sum + r, 0) / returns.length
    const volatility = this.calculateVolatility(returns)
    const sharpeRatio = volatility > 0 ? (avgReturn - 7) / volatility : 0 // Assuming 7% risk-free rate

    return {
      totalInvestment,
      totalCurrentValue,
      totalProfitLoss,
      totalProfitLossPercentage,
      xirr,
      sharpeRatio,
      volatility,
      bestPerformer: portfolios.reduce((best, current) => 
        current.profitLossPercentage > best.profitLossPercentage ? current : best
      ),
      worstPerformer: portfolios.reduce((worst, current) => 
        current.profitLossPercentage < worst.profitLossPercentage ? current : worst
      )
    }
  }

  private calculateXIRR(portfolios: any[]): number {
    // Simplified XIRR calculation
    // In a real implementation, you'd use a proper XIRR algorithm
    const totalInvestment = portfolios.reduce((sum, p) => sum + p.investedAmount, 0)
    const totalCurrentValue = portfolios.reduce((sum, p) => sum + p.currentValue, 0)
    const avgDays = portfolios.reduce((sum, p) => {
      const days = (new Date().getTime() - new Date(p.investmentDate).getTime()) / (1000 * 60 * 60 * 24)
      return sum + days
    }, 0) / portfolios.length

    if (avgDays === 0) return 0
    
    const annualizedReturn = Math.pow(totalCurrentValue / totalInvestment, 365 / avgDays) - 1
    return annualizedReturn * 100
  }

  private calculateVolatility(returns: number[]): number {
    const mean = returns.reduce((sum, r) => sum + r, 0) / returns.length
    const variance = returns.reduce((sum, r) => sum + Math.pow(r - mean, 2), 0) / returns.length
    return Math.sqrt(variance)
  }
}

// Singleton instance
export const navTracker = new NAVTracker()
