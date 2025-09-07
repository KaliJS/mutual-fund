'use client'

import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { 
  TrendingUp, 
  TrendingDown, 
  BarChart3, 
  PlusCircle,
  ArrowUpRight,
  ArrowDownRight,
  Eye,
  RefreshCw
} from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/lib/auth-context'
import { formatCurrency, formatPercentage } from '@/lib/utils'
import Navbar from '@/components/navbar'
import Link from 'next/link'
import { LoadingSpinner, TableSkeleton } from '@/components/ui/loading'
import toast from 'react-hot-toast'

interface Portfolio {
  id: string
  fundName: string
  investedAmount: number
  currentValue: number
  profitLoss: number
  profitLossPercentage: number
  units: number
  schemeCode?: string
}

interface PortfolioSummary {
  totalInvestment: number
  totalCurrentValue: number
  totalProfitLoss: number
  totalProfitLossPercentage: number
  totalFunds: number
}

export default function PortfolioPage() {
  const { user, userData } = useAuth()
  const [portfolios, setPortfolios] = useState<Portfolio[]>([])
  const [portfolioSummary, setPortfolioSummary] = useState<PortfolioSummary | null>(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)

  useEffect(() => {
    if (user) {
      fetchPortfolioData()
    }
  }, [user])

  const fetchPortfolioData = async () => {
    try {
      const response = await fetch(`/api/portfolio?userId=${user?.uid}`)
      if (response.ok) {
        const data = await response.json()
        setPortfolios(data.portfolios || [])
        setPortfolioSummary(data.summary || null)
      } else {
        // If no real data, set empty arrays
        setPortfolios([])
        setPortfolioSummary({
          totalInvestment: 0,
          totalCurrentValue: 0,
          totalProfitLoss: 0,
          totalProfitLossPercentage: 0,
          totalFunds: 0
        })
      }
    } catch (error) {
      console.error('Error fetching portfolio:', error)
      setPortfolios([])
      setPortfolioSummary({
        totalInvestment: 0,
        totalCurrentValue: 0,
        totalProfitLoss: 0,
        totalProfitLossPercentage: 0,
        totalFunds: 0
      })
    } finally {
      setLoading(false)
    }
  }

  const refreshPortfolio = async () => {
    setRefreshing(true)
    try {
      await fetchPortfolioData()
      toast.success('Portfolio refreshed successfully!')
    } catch (error) {
      toast.error('Failed to refresh portfolio')
    } finally {
      setRefreshing(false)
    }
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100">
        <Navbar />
        <div className="flex items-center justify-center min-h-[60vh]">
          <Card className="p-8 text-center">
            <CardTitle className="mb-4">Authentication Required</CardTitle>
            <CardDescription className="mb-6">
              Please sign in to view your portfolio
            </CardDescription>
            <Link href="/auth/signin">
              <Button>Sign In</Button>
            </Link>
          </Card>
        </div>
      </div>
    )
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
              <h1 className="text-3xl md:text-4xl font-bold text-gray-900 mb-2">
                My Portfolio
              </h1>
              <p className="text-gray-600">
                Track and manage your mutual fund investments
              </p>
            </div>
            <div className="flex gap-2">
              <Button 
                onClick={refreshPortfolio}
                disabled={refreshing}
                variant="outline"
                size="sm"
              >
                <RefreshCw className={`h-4 w-4 mr-2 ${refreshing ? 'animate-spin' : ''}`} />
                Refresh
              </Button>
              <Link href="/funds">
                <Button size="sm">
                  <PlusCircle className="h-4 w-4 mr-2" />
                  Add Investment
                </Button>
              </Link>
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
            <Card>
              <CardContent className="p-6">
                <TableSkeleton rows={8} columns={5} />
              </CardContent>
            </Card>
          </div>
        ) : (
          <>
            {/* Portfolio Summary */}
            {portfolioSummary && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.1 }}
                className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8"
              >
                <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg">
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-gray-600 mb-1">
                          Total Investment
                        </p>
                        <p className="text-2xl font-bold text-gray-900">
                          {formatCurrency(portfolioSummary.totalInvestment)}
                        </p>
                      </div>
                      <div className="p-3 rounded-full bg-blue-100">
                        <BarChart3 className="h-6 w-6 text-blue-600" />
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg">
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-gray-600 mb-1">
                          Current Value
                        </p>
                        <p className="text-2xl font-bold text-gray-900">
                          {formatCurrency(portfolioSummary.totalCurrentValue)}
                        </p>
                      </div>
                      <div className="p-3 rounded-full bg-green-100">
                        <TrendingUp className="h-6 w-6 text-green-600" />
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg">
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-gray-600 mb-1">
                          Total Returns
                        </p>
                        <p className={`text-2xl font-bold ${portfolioSummary.totalProfitLoss >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                          {formatCurrency(portfolioSummary.totalProfitLoss)}
                        </p>
                        <p className={`text-sm ${portfolioSummary.totalProfitLoss >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                          {formatPercentage(portfolioSummary.totalProfitLossPercentage)}
                        </p>
                      </div>
                      <div className={`p-3 rounded-full ${portfolioSummary.totalProfitLoss >= 0 ? 'bg-green-100' : 'bg-red-100'}`}>
                        {portfolioSummary.totalProfitLoss >= 0 ? (
                          <ArrowUpRight className="h-6 w-6 text-green-600" />
                        ) : (
                          <ArrowDownRight className="h-6 w-6 text-red-600" />
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg">
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-gray-600 mb-1">
                          Total Funds
                        </p>
                        <p className="text-2xl font-bold text-gray-900">
                          {portfolioSummary.totalFunds}
                        </p>
                      </div>
                      <div className="p-3 rounded-full bg-purple-100">
                        <Eye className="h-6 w-6 text-purple-600" />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            )}

            {/* Portfolio Holdings */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.2 }}
            >
              <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg">
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <BarChart3 className="h-5 w-5 mr-2 text-blue-600" />
                    Portfolio Holdings
                  </CardTitle>
                  <CardDescription>
                    Detailed view of all your mutual fund investments
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {portfolios.length === 0 ? (
                    <div className="text-center py-12">
                      <div className="w-16 h-16 mx-auto mb-4 bg-gray-100 rounded-full flex items-center justify-center">
                        <BarChart3 className="h-8 w-8 text-gray-400" />
                      </div>
                      <h3 className="text-lg font-medium text-gray-900 mb-2">
                        No investments yet
                      </h3>
                      <p className="text-gray-600 mb-6">
                        Start building your portfolio by investing in mutual funds
                      </p>
                      <Link href="/funds">
                        <Button>
                          <PlusCircle className="h-4 w-4 mr-2" />
                          Explore Funds
                        </Button>
                      </Link>
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full">
                        <thead>
                          <tr className="border-b border-gray-200">
                            <th className="text-left py-3 px-4 font-medium text-gray-600">Fund Name</th>
                            <th className="text-right py-3 px-4 font-medium text-gray-600">Invested</th>
                            <th className="text-right py-3 px-4 font-medium text-gray-600">Current Value</th>
                            <th className="text-right py-3 px-4 font-medium text-gray-600">P&L</th>
                            <th className="text-right py-3 px-4 font-medium text-gray-600">Units</th>
                            <th className="text-right py-3 px-4 font-medium text-gray-600">Actions</th>
                          </tr>
                        </thead>
                        <tbody>
                          {portfolios.map((portfolio, index) => (
                            <tr key={index} className="border-b border-gray-100 hover:bg-gray-50/50">
                              <td className="py-4 px-4">
                                <div className="font-medium text-gray-900">
                                  {portfolio.fundName}
                                </div>
                                {portfolio.schemeCode && (
                                  <div className="text-sm text-gray-500">
                                    {portfolio.schemeCode}
                                  </div>
                                )}
                              </td>
                              <td className="text-right py-4 px-4 text-gray-600">
                                {formatCurrency(portfolio.investedAmount)}
                              </td>
                              <td className="text-right py-4 px-4 font-medium text-gray-900">
                                {formatCurrency(portfolio.currentValue)}
                              </td>
                              <td className="text-right py-4 px-4">
                                <div className={`font-medium ${portfolio.profitLoss >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                                  {formatCurrency(portfolio.profitLoss)}
                                </div>
                                <div className={`text-sm ${portfolio.profitLoss >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                                  {formatPercentage(portfolio.profitLossPercentage)}
                                </div>
                              </td>
                              <td className="text-right py-4 px-4 text-gray-600">
                                {portfolio.units.toFixed(2)}
                              </td>
                              <td className="text-right py-4 px-4">
                                <Link href={`/funds/${portfolio.id}`}>
                                  <Button variant="ghost" size="sm">
                                    <Eye className="h-4 w-4" />
                                  </Button>
                                </Link>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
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
