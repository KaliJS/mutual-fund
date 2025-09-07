'use client'

import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { 
  TrendingUp, 
  TrendingDown, 
  BarChart3, 
  Activity,
  RefreshCw,
  ArrowUpRight,
  ArrowDownRight,
  Wifi,
  WifiOff,
  AlertCircle
} from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/lib/auth-context'
import { formatCurrency, formatPercentage } from '@/lib/utils'
import Navbar from '@/components/navbar'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import { LoadingSpinner, ChartSkeleton } from '@/components/ui/loading'
import { useMarketDataFree } from '@/hooks/useMarketDataFree'
import type { MarketIndex } from '@/hooks/useMarketDataFree'
import toast from 'react-hot-toast'

interface TopPerformer {
  fundName: string
  returns1Y: number
  category: string
  aum: number
}

export default function MarketsPage() {
  const { user } = useAuth()
  const { data: marketData, isConnected, isReconnecting, error, lastUpdate, reconnect, refresh } = useMarketDataFree()
  const [topPerformers, setTopPerformers] = useState<TopPerformer[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    // Load top performers data (this could also be real-time in the future)
    fetchTopPerformers()
  }, [])

  useEffect(() => {
    // Show connection status changes
    if (error) {
      toast.error(`Market data connection error: ${error}`)
    } else if (isConnected && !isReconnecting) {
      toast.success('Connected to live market data')
    }
  }, [error, isConnected, isReconnecting])

  // Debug function to test API
  const testAPI = async () => {
    try {
      console.log('Testing free market endpoints...')
      await fetch('/api/market/indices').then(r => r.json()).then(console.log)
      await fetch('/api/market/trending').then(r => r.json()).then(console.log)
    } catch (error) {
      console.error('API discovery failed:', error)
    }
  }

  const fetchTopPerformers = async () => {
    try {
      // Simulate API call delay
      await new Promise(resolve => setTimeout(resolve, 1000))
      
      setTopPerformers([
        { fundName: 'Axis Small Cap Fund Direct Growth', returns1Y: 42.5, category: 'Small Cap', aum: 12500 },
        { fundName: 'SBI Technology Opportunities Fund Direct Growth', returns1Y: 38.2, category: 'Sectoral', aum: 8900 },
        { fundName: 'ICICI Prudential Pharma Healthcare Direct Growth', returns1Y: 35.8, category: 'Sectoral', aum: 6750 },
        { fundName: 'Mirae Asset Emerging Bluechip Fund Direct Growth', returns1Y: 32.1, category: 'Large & Mid Cap', aum: 15600 },
        { fundName: 'HDFC Mid-Cap Opportunities Fund Direct Growth', returns1Y: 28.9, category: 'Mid Cap', aum: 11200 }
      ])

    } catch (error) {
      console.error('Error fetching top performers:', error)
      toast.error('Failed to load top performers data')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100">
      <Navbar />
      
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="mb-8"
        >
          <div className="flex items-center justify-between">
            <div>
              <div className="flex items-center gap-3 mb-2">
                <h1 className="text-3xl md:text-4xl font-bold text-gray-900">
                  Market Insights
                </h1>
                {/* Connection Status Indicator */}
                <div className={`flex items-center gap-2 px-3 py-1 rounded-full text-sm ${
                  isConnected ? 'bg-green-100 text-green-700' :
                  isReconnecting ? 'bg-yellow-100 text-yellow-700' :
                  'bg-red-100 text-red-700'
                }`}>
                  {isConnected ? (
                    <>
                      <Wifi className="h-4 w-4" />
                      <span>Live</span>
                    </>
                  ) : isReconnecting ? (
                    <>
                      <RefreshCw className="h-4 w-4 animate-spin" />
                      <span>Connecting...</span>
                    </>
                  ) : (
                    <>
                      <WifiOff className="h-4 w-4" />
                      <span>Offline</span>
                    </>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-4">
                <p className="text-gray-600">
                  Stay updated with real-time market data and trends
                </p>
                {lastUpdate && (
                  <p className="text-sm text-gray-500">
                    Last updated: {lastUpdate.toLocaleTimeString()}
                  </p>
                )}
              </div>
            </div>
            <div className="flex items-center gap-2">
              {error && (
                <Button 
                  onClick={reconnect}
                  variant="outline"
                  size="sm"
                  className="text-red-600 border-red-300 hover:bg-red-50"
                >
                  <AlertCircle className="h-4 w-4 mr-2" />
                  Reconnect
                </Button>
              )}
              <Button 
                onClick={refresh}
                variant="outline"
                size="sm"
              >
                <RefreshCw className="h-4 w-4 mr-2" />
                Refresh Data
              </Button>
              {process.env.NODE_ENV === 'development' && (
                <Button 
                  onClick={testAPI}
                  variant="outline"
                  size="sm"
                  className="text-blue-600"
                >
                  🔍 Test API
                </Button>
              )}
            </div>
          </div>
        </motion.div>

        {loading ? (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="h-32 bg-gray-200 rounded-lg animate-pulse"></div>
              ))}
            </div>
            <div className="grid lg:grid-cols-2 gap-6">
              <ChartSkeleton />
              <div className="space-y-4">
                {Array.from({ length: 5 }).map((_, i) => (
                  <div key={i} className="h-16 bg-gray-200 rounded animate-pulse"></div>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <>
            {/* Market Indices */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.1 }}
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8"
            >
              {marketData?.indices.map((index, i) => (
                <motion.div
                  key={index.symbol}
                  initial={{ scale: 1 }}
                  animate={{ scale: [1, 1.02, 1] }}
                  transition={{ duration: 0.5 }}
                  className="relative"
                >
                  <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg overflow-hidden">
                    <CardContent className="p-6">
                      <div className="flex items-center justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <p className="text-sm font-medium text-gray-600">
                              {index.name}
                            </p>
                            {isConnected && (
                              <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                            )}
                          </div>
                          <p className="text-2xl font-bold text-gray-900">
                            {index.value.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                          </p>
                          <div className={`flex items-center text-sm ${index.change >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                            {index.change >= 0 ? (
                              <ArrowUpRight className="h-4 w-4 mr-1" />
                            ) : (
                              <ArrowDownRight className="h-4 w-4 mr-1" />
                            )}
                            {Math.abs(index.change).toFixed(2)} ({formatPercentage(Math.abs(index.changePercentage))})
                          </div>
                          <p className="text-xs text-gray-400 mt-1">
                            {new Date(index.lastUpdated).toLocaleTimeString()}
                          </p>
                        </div>
                        <div className={`p-3 rounded-full ${index.change >= 0 ? 'bg-green-100' : 'bg-red-100'}`}>
                          {index.change >= 0 ? (
                            <TrendingUp className={`h-6 w-6 text-green-600`} />
                          ) : (
                            <TrendingDown className={`h-6 w-6 text-red-600`} />
                          )}
                        </div>
                      </div>
                    </CardContent>
                    {/* Real-time update indicator */}
                    {isConnected && (
                      <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-green-400 to-blue-500"></div>
                    )}
                  </Card>
                </motion.div>
              )) || (
                // Loading skeleton if no data yet
                Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="h-32 bg-gray-200 rounded-lg animate-pulse"></div>
                ))
              )}
            </motion.div>

            <div className="grid lg:grid-cols-2 gap-8">
              {/* Market Chart */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.2 }}
              >
                <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg">
                  <CardHeader>
                    <CardTitle className="flex items-center justify-between">
                      <div className="flex items-center">
                        <Activity className="h-5 w-5 mr-2 text-blue-600" />
                        Market Movement Today
                      </div>
                      {isConnected && (
                        <div className="flex items-center gap-2 text-sm text-green-600">
                          <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                          Live Updates
                        </div>
                      )}
                    </CardTitle>
                    <CardDescription>
                      Real-time intraday performance of major indices
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    {marketData?.chartData ? (
                      <div className="h-80">
                        <ResponsiveContainer width="100%" height="100%">
                          <LineChart data={marketData.chartData}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                            <XAxis 
                              dataKey="time" 
                              stroke="#666"
                              fontSize={12}
                            />
                            <YAxis 
                              stroke="#666"
                              fontSize={12}
                              domain={['dataMin - 100', 'dataMax + 100']}
                              tickFormatter={(value) => value.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                            />
                            <Tooltip 
                              formatter={(value, name) => [
                                Number(value).toLocaleString('en-IN', { minimumFractionDigits: 2 }),
                                name === 'nifty' ? 'NIFTY 50' : 'SENSEX'
                              ]}
                              labelStyle={{ color: '#666' }}
                              contentStyle={{ 
                                backgroundColor: 'white', 
                                border: '1px solid #e5e7eb',
                                borderRadius: '8px'
                              }}
                            />
                            <Line 
                              type="monotone" 
                              dataKey="nifty" 
                              stroke="#3B82F6" 
                              strokeWidth={3}
                              dot={false}
                              name="nifty"
                              strokeDasharray={isConnected ? "0" : "5,5"}
                            />
                            <Line 
                              type="monotone" 
                              dataKey="sensex" 
                              stroke="#8B5CF6" 
                              strokeWidth={3}
                              dot={false}
                              name="sensex"
                              strokeDasharray={isConnected ? "0" : "5,5"}
                            />
                          </LineChart>
                        </ResponsiveContainer>
                      </div>
                    ) : (
                      <ChartSkeleton />
                    )}
                    {/* Chart footer with timestamp */}
                    {lastUpdate && (
                      <div className="flex justify-between items-center mt-4 pt-4 border-t border-gray-200">
                        <p className="text-xs text-gray-500">
                          Chart updates every 5 seconds during market hours
                        </p>
                        <p className="text-xs text-gray-500">
                          Last updated: {lastUpdate.toLocaleTimeString()}
                        </p>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </motion.div>

              {/* Top Performers */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.3 }}
              >
                <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg">
                  <CardHeader>
                    <CardTitle className="flex items-center">
                      <TrendingUp className="h-5 w-5 mr-2 text-green-600" />
                      Top Performing Funds (1Y)
                    </CardTitle>
                    <CardDescription>
                      Best performing mutual funds over the last year
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      {topPerformers.map((fund, index) => (
                        <div key={index} className="flex items-center justify-between p-4 bg-gray-50/50 rounded-lg">
                          <div className="flex-1">
                            <h4 className="font-medium text-gray-900 text-sm">
                              {fund.fundName}
                            </h4>
                            <div className="flex items-center gap-4 mt-1">
                              <span className="text-xs bg-blue-100 text-blue-700 px-2 py-1 rounded">
                                {fund.category}
                              </span>
                              <span className="text-xs text-gray-500">
                                AUM: {formatCurrency(fund.aum * 1000000)}
                              </span>
                            </div>
                          </div>
                          <div className="text-right">
                            <div className="text-lg font-bold text-green-600">
                              +{fund.returns1Y}%
                            </div>
                            <div className="text-xs text-gray-500">1Y Returns</div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            </div>

            {/* Market Status & Insights */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.4 }}
              className="mt-8"
            >
              <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg">
                <CardHeader>
                  <CardTitle className="flex items-center justify-between">
                    <div className="flex items-center">
                      <BarChart3 className="h-5 w-5 mr-2 text-purple-600" />
                      Market Status & Insights
                    </div>
                    {marketData && (
                      <div className="text-sm text-gray-500">
                        Data as of {marketData.timestamp.toLocaleString()}
                      </div>
                    )}
                  </CardTitle>
                  <CardDescription>
                    Real-time market status and investment opportunities
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="grid md:grid-cols-4 gap-6">
                    <div className={`p-4 rounded-lg ${isConnected ? 'bg-green-50' : 'bg-red-50'}`}>
                      <h4 className={`font-semibold mb-2 ${isConnected ? 'text-green-900' : 'text-red-900'}`}>
                        Market Status
                      </h4>
                      <div className="flex items-center gap-2 mb-2">
                        {isConnected ? (
                          <Wifi className="h-4 w-4 text-green-600" />
                        ) : (
                          <WifiOff className="h-4 w-4 text-red-600" />
                        )}
                        <span className={`text-sm font-medium ${isConnected ? 'text-green-700' : 'text-red-700'}`}>
                          {isConnected ? 'Live Trading' : 'Market Closed'}
                        </span>
                      </div>
                      <p className={`text-sm ${isConnected ? 'text-green-700' : 'text-red-700'}`}>
                        {isConnected ? 
                          'Real-time data streaming from exchange' : 
                          'Market data will resume during trading hours'
                        }
                      </p>
                    </div>
                    
                    <div className="p-4 bg-blue-50 rounded-lg">
                      <h4 className="font-semibold text-blue-900 mb-2">Market Sentiment</h4>
                      <p className="text-blue-700 text-sm">
                        {marketData?.indices.filter(i => i.change > 0).length || 0} of {marketData?.indices.length || 4} indices are positive.
                        {(marketData?.indices.filter(i => i.change > 0).length || 0) > 2 ? 
                          ' Bullish sentiment prevailing.' : 
                          ' Mixed market conditions.'
                        }
                      </p>
                    </div>
                    
                    <div className="p-4 bg-purple-50 rounded-lg">
                      <h4 className="font-semibold text-purple-900 mb-2">Volatility Alert</h4>
                      <p className="text-purple-700 text-sm">
                        {marketData?.indices.some(i => Math.abs(i.changePercentage) > 1) ? 
                          'High volatility detected. Exercise caution.' : 
                          'Moderate volatility. Good for systematic investing.'
                        }
                      </p>
                    </div>
                    
                    <div className="p-4 bg-yellow-50 rounded-lg">
                      <h4 className="font-semibold text-yellow-900 mb-2">SIP Opportunity</h4>
                      <p className="text-yellow-700 text-sm">
                        {lastUpdate ? 
                          `Current levels present systematic investment opportunities. Last updated ${lastUpdate.toLocaleTimeString()}.` :
                          'Monitor market levels for systematic investment plans.'
                        }
                      </p>
                    </div>
                  </div>

                  {/* Connection Status */}
                  {error && (
                    <div className="mt-6 p-4 bg-red-50 border border-red-200 rounded-lg">
                      <div className="flex items-center gap-2 mb-2">
                        <AlertCircle className="h-4 w-4 text-red-500" />
                        <h4 className="font-semibold text-red-900">Connection Error</h4>
                      </div>
                      <p className="text-red-700 text-sm mb-3">{error}</p>
                      <Button 
                        onClick={reconnect}
                        size="sm"
                        variant="outline"
                        className="text-red-700 border-red-300 hover:bg-red-50"
                      >
                        <RefreshCw className="h-4 w-4 mr-2" />
                        Reconnect to Live Data
                      </Button>
                    </div>
                  )}
                </CardContent>
              </Card>
            </motion.div>
          </>
        )}
      </div>
    </div>
  )
}
