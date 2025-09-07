'use client'

import { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import { motion } from 'framer-motion'
import { ArrowLeft, Heart, TrendingUp, TrendingDown, Activity, Star, Shield, Calendar, DollarSign } from 'lucide-react'
import Link from 'next/link'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/lib/auth-context'
import { formatCurrency, formatPercentage, getRiskLevelColor, getReturnColor } from '@/lib/utils'
import Navbar from '@/components/navbar'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts'
import { indianMutualFundAPI } from '@/lib/indian-mf-api'

interface FundDetails {
  id: string
  schemeName: string
  schemeCode: string
  nav: number
  date: string
  fundHouse: string
  schemeType: string
  category: string
  riskLevel: string
  rating: number
  aum: number
  expenseRatio: number
  returns: {
    [key: string]: number
  }
  topHoldings: Array<{
    company: string
    percentage: number
    currentPrice?: number
    dayChange?: number
    sector?: string
  }>
  sectorAllocation: Array<{
    sector: string
    percentage: number
  }>
  historicalNav: Array<{
    date: string
    nav: number
  }>
  portfolioComposition: {
    equity: number
    cash: number
    debt: number
  }
}

interface StockPrice {
  symbol: string
  price: number
  change: number
  changePercent: number
}

export default function FundDetailsPage() {
  const params = useParams()
  const { user } = useAuth()
  const [fund, setFund] = useState<FundDetails | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [isWishlisted, setIsWishlisted] = useState(false)

  // Get stock symbols from fund holdings
  const stockSymbols = fund?.topHoldings?.map(holding => holding.company) || []
  
  // Real-time data state (simplified without WebSocket)
  const [stockPrices, setStockPrices] = useState<any>({})
  const [fundUpdate, setFundUpdate] = useState<any>(null)
  const [portfolioProgress, setPortfolioProgress] = useState<any>(null)
  const [connectionStatus, setConnectionStatus] = useState('connected')
  const [isLive, setIsLive] = useState(true)

  useEffect(() => {
    if (params.id) {
      fetchFundDetails(params.id as string)
    }
  }, [params.id])

  useEffect(() => {
    if (user && fund) {
      checkWishlistStatus()
    }
  }, [user, fund])

  const fetchFundDetails = async (fundId: string) => {
    try {
      setLoading(true)
      setError(null)

      const response = await fetch(`/api/mutual-funds/${fundId}`)
      if (!response.ok) {
        throw new Error('Fund not found')
      }

      const data = await response.json()
      
      // Enhance fund data with mock real-time stock holdings
      const enhancedFund = {
        ...data.fund,
        topHoldings: data.fund.topHoldings?.map((holding: any, index: number) => ({
          ...holding,
          currentPrice: 1000 + (index * 100),
          dayChange: (Math.random() - 0.5) * 5,
          sector: ['Technology', 'Financial Services', 'Healthcare', 'Consumer Goods', 'Industrial'][index % 5]
        })) || []
      }
      
      setFund(enhancedFund)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch fund details')
    } finally {
      setLoading(false)
    }
  }

  const checkWishlistStatus = async () => {
    if (!user || !fund) return

    try {
      const response = await fetch(`/api/wishlist?userId=${user.uid}`)
      if (response.ok) {
        const data = await response.json()
        const isInWishlist = data.wishlist.some((item: any) => item.fundId === fund.id)
        setIsWishlisted(isInWishlist)
      }
    } catch (error) {
      console.error('Error checking wishlist status:', error)
    }
  }

  const toggleWishlist = async () => {
    if (!user || !fund) return

    try {
      if (isWishlisted) {
        const response = await fetch(`/api/wishlist?userId=${user.uid}&fundId=${fund.id}`, {
          method: 'DELETE'
        })
        if (response.ok) {
          setIsWishlisted(false)
        }
      } else {
        const response = await fetch('/api/wishlist', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            userId: user.uid,
            fundId: fund.id,
            fundName: fund.schemeName,
            schemeCode: fund.schemeCode
          })
        })
        if (response.ok) {
          setIsWishlisted(true)
        }
      }
    } catch (error) {
      console.error('Error updating wishlist:', error)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100">
        <Navbar />
        <div className="container mx-auto px-4 py-8">
          <div className="animate-pulse space-y-6">
            <div className="h-8 bg-gray-300 rounded w-1/4"></div>
            <div className="h-64 bg-gray-300 rounded"></div>
            <div className="h-96 bg-gray-300 rounded"></div>
          </div>
        </div>
      </div>
    )
  }

  if (error || !fund) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100">
        <Navbar />
        <div className="container mx-auto px-4 py-8">
          <Card className="p-8 text-center">
            <CardTitle className="mb-4 text-red-600">Fund Not Found</CardTitle>
            <CardDescription className="mb-6">
              {error || 'The requested mutual fund could not be found.'}
            </CardDescription>
            <Link href="/funds">
              <Button>Back to Funds</Button>
            </Link>
          </Card>
        </div>
      </div>
    )
  }

  const sectorColors = ['#3B82F6', '#8B5CF6', '#10B981', '#F59E0B', '#EF4444', '#6B7280']

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100">
      <Navbar />
      
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Back Button */}
        <Link href="/funds" className="inline-flex items-center text-sm text-gray-600 hover:text-gray-900 mb-6">
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Funds
        </Link>

        {/* Fund Header with Real-time Progress */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-xl">
            <CardHeader className="pb-4">
              <div className="flex justify-between items-start">
                <div className="flex-1">
                  <CardTitle className="text-2xl md:text-3xl font-bold text-gray-900 mb-2">
                    {fund.schemeName}
                  </CardTitle>
                  <CardDescription className="text-lg text-gray-600 mb-4">
                    {fund.fundHouse} • {fund.category} • {fund.schemeType}
                  </CardDescription>
                  
                  {/* Real-time Portfolio Progress */}
                  <div className="bg-gradient-to-r from-blue-50 to-purple-50 p-4 rounded-lg mb-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm text-gray-600">Portfolio Average Progress</p>
                        <div className="flex items-center space-x-2">
                          <span className="text-2xl font-bold text-gray-900">
                            {formatCurrency(portfolioProgress.value)}
                          </span>
                          <div className={`flex items-center ${portfolioProgress.change >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                            {portfolioProgress.change >= 0 ? (
                              <TrendingUp className="h-4 w-4 mr-1" />
                            ) : (
                              <TrendingDown className="h-4 w-4 mr-1" />
                            )}
                            <span className="font-medium">
                              {formatPercentage(Math.abs(portfolioProgress.change))}
                            </span>
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center space-x-2">
                        <Activity className={`h-5 w-5 ${isLive ? 'text-green-500 animate-pulse' : 'text-gray-400'}`} />
                        <span className={`text-sm font-medium ${isLive ? 'text-green-600' : 'text-gray-500'}`}>
                          {connectionStatus === 'connected' ? 'LIVE' : connectionStatus.toUpperCase()}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div>
                      <p className="text-sm text-gray-600">Current NAV</p>
                      <p className="text-xl font-semibold">{formatCurrency(fund.nav)}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600">1Y Return</p>
                      <p className={`text-xl font-semibold ${getReturnColor(fund.returns['1y'])}`}>
                        {formatPercentage(fund.returns['1y'])}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600">AUM</p>
                      <p className="text-xl font-semibold">{formatCurrency(fund.aum)}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600">Expense Ratio</p>
                      <p className="text-xl font-semibold">{fund.expenseRatio}%</p>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col items-end space-y-2">
                  {user && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={toggleWishlist}
                      className="flex items-center"
                    >
                      <Heart 
                        className={`h-4 w-4 mr-2 ${
                          isWishlisted ? 'text-red-500 fill-current' : 'text-gray-400'
                        }`} 
                      />
                      {isWishlisted ? 'Remove from Wishlist' : 'Add to Wishlist'}
                    </Button>
                  )}
                  
                  <div className="flex items-center space-x-2">
                    {[...Array(5)].map((_, i) => (
                      <Star
                        key={i}
                        className={`h-4 w-4 ${
                          i < fund.rating ? 'text-yellow-400 fill-current' : 'text-gray-300'
                        }`}
                      />
                    ))}
                    <span className="text-sm text-gray-600">({fund.rating})</span>
                  </div>
                  
                  <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getRiskLevelColor(fund.riskLevel)}`}>
                    <Shield className="h-3 w-3 mr-1" />
                    {fund.riskLevel} Risk
                  </span>
                </div>
              </div>
            </CardHeader>
          </Card>
        </motion.div>

        {/* Real-time Stock Holdings */}
        <div className="grid lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-6">
            {/* Top Holdings with Real-time Prices */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
            >
              <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg">
                <CardHeader className="flex flex-row items-center justify-between">
                  <CardTitle className="flex items-center">
                    <Activity className="h-5 w-5 mr-2 text-green-500" />
                    Top Holdings - Live Prices
                  </CardTitle>
                  <div className="flex items-center space-x-2">
                    <div className={`w-2 h-2 rounded-full ${isLive ? 'bg-green-500 animate-pulse' : 'bg-gray-400'}`}></div>
                    <span className={`text-sm font-medium ${isLive ? 'text-green-600' : 'text-gray-500'}`}>
                      {isLive ? 'Real-time' : 'Offline'}
                    </span>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {fund.topHoldings.map((holding, index) => {
                      const stockPrice = stockPrices[holding.company]
                      return (
                        <div key={index} className="p-4 border border-gray-200 rounded-lg hover:shadow-md transition-shadow">
                          <div className="flex justify-between items-center">
                            <div className="flex-1">
                              <div className="flex items-center space-x-3">
                                <div>
                                  <p className="font-semibold text-gray-900">{holding.company}</p>
                                  <p className="text-sm text-gray-600">{holding.sector}</p>
                                </div>
                              </div>
                            </div>
                            
                            <div className="text-center">
                              <p className="text-sm text-gray-600">Allocation</p>
                              <p className="font-semibold">{holding.percentage}%</p>
                            </div>
                            
                            <div className="text-right">
                              <p className="text-sm text-gray-600">Live Price</p>
                              <div className="flex items-center space-x-2">
                                <span className="font-semibold text-gray-900">
                                  ₹{stockPrice?.price?.toFixed(2) || '---'}
                                </span>
                                {stockPrice && (
                                  <span className={`text-sm font-medium ${stockPrice.changePercent >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                                    {stockPrice.changePercent >= 0 ? '+' : ''}
                                    {stockPrice.changePercent.toFixed(2)}%
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </CardContent>
              </Card>
            </motion.div>

            {/* Performance Chart */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
            >
              <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg">
                <CardHeader>
                  <CardTitle>NAV Performance</CardTitle>
                  <CardDescription>Historical NAV movement over time</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="h-80">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={fund.historicalNav}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                        <XAxis 
                          dataKey="date" 
                          stroke="#666"
                          fontSize={12}
                        />
                        <YAxis 
                          stroke="#666"
                          fontSize={12}
                          tickFormatter={(value) => `₹${value}`}
                        />
                        <Tooltip 
                          formatter={(value) => [`₹${(value as number).toFixed(2)}`, 'NAV']}
                          labelStyle={{ color: '#666' }}
                          contentStyle={{ 
                            backgroundColor: 'white', 
                            border: '1px solid #e5e7eb',
                            borderRadius: '8px'
                          }}
                        />
                        <Line 
                          type="monotone" 
                          dataKey="nav" 
                          stroke="#3B82F6" 
                          strokeWidth={2}
                          dot={false}
                          activeDot={{ r: 4, stroke: '#3B82F6', strokeWidth: 2 }}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Sector Allocation */}
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.3 }}
            >
              <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg">
                <CardHeader>
                  <CardTitle>Sector Allocation</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="h-48 mb-4">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={fund.sectorAllocation}
                          cx="50%"
                          cy="50%"
                          innerRadius={30}
                          outerRadius={70}
                          paddingAngle={2}
                          dataKey="percentage"
                        >
                          {fund.sectorAllocation.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={sectorColors[index % sectorColors.length]} />
                          ))}
                        </Pie>
                        <Tooltip formatter={(value) => [`${value}%`, 'Allocation']} />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="space-y-2">
                    {fund.sectorAllocation.map((sector, index) => (
                      <div key={index} className="flex items-center justify-between">
                        <div className="flex items-center">
                          <div 
                            className="w-3 h-3 rounded-full mr-2"
                            style={{ backgroundColor: sectorColors[index % sectorColors.length] }}
                          />
                          <span className="text-sm text-gray-600">{sector.sector}</span>
                        </div>
                        <span className="text-sm font-medium">{sector.percentage}%</span>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </motion.div>

            {/* Returns */}
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.4 }}
            >
              <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg">
                <CardHeader>
                  <CardTitle>Returns</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {Object.entries(fund.returns).map(([period, returnValue]) => (
                      <div key={period} className="flex justify-between items-center">
                        <span className="text-gray-600 uppercase">{period}</span>
                        <span className={`font-semibold ${getReturnColor(returnValue)}`}>
                          {formatPercentage(returnValue)}
                        </span>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </motion.div>

            {/* Fund Info */}
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.5 }}
            >
              <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg">
                <CardHeader>
                  <CardTitle>Fund Information</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Scheme Code</span>
                    <span className="font-medium">{fund.schemeCode}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Fund Type</span>
                    <span className="font-medium">{fund.schemeType}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Category</span>
                    <span className="font-medium">{fund.category}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Last Updated</span>
                    <span className="font-medium">{fund.date}</span>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          </div>
        </div>
      </div>
    </div>
  )
}
