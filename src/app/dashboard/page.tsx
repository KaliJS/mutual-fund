'use client'

import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { 
  TrendingUp, 
  TrendingDown, 
  Eye, 
  PlusCircle, 
  BarChart3, 
  DollarSign,
  Target,
  Clock,
  ArrowUpRight,
  ArrowDownRight,
  Heart,
  Activity,
  RefreshCw
} from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/lib/auth-context'
import { formatCurrency, formatPercentage, formatNumber } from '@/lib/utils'
import Navbar from '@/components/navbar'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts'
import Link from 'next/link'
import { FullPageLoading, LoadingCard, TableSkeleton, ChartSkeleton } from '@/components/ui/loading'
import toast from 'react-hot-toast'

interface PortfolioSummary {
  totalInvestment: number
  totalCurrentValue: number
  totalProfitLoss: number
  totalProfitLossPercentage: number
  totalFunds: number
}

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

interface WishlistItem {
  id: string
  fundName: string
  fundId: string
  schemeCode?: string
  addedAt: Date
}

interface RecentActivity {
  id: string
  type: 'investment' | 'redemption' | 'wishlist'
  fundName: string
  amount?: number
  date: Date
}

const mockPortfolioData = [
  { month: 'Jan', value: 85000 },
  { month: 'Feb', value: 88000 },
  { month: 'Mar', value: 82000 },
  { month: 'Apr', value: 95000 },
  { month: 'May', value: 92000 },
  { month: 'Jun', value: 105000 },
  { month: 'Jul', value: 110000 },
  { month: 'Aug', value: 115000 },
  { month: 'Sep', value: 108000 },
  { month: 'Oct', value: 120000 },
  { month: 'Nov', value: 125000 },
  { month: 'Dec', value: 132000 }
]

const mockAllocationData = [
  { name: 'Large Cap', value: 45, color: '#3B82F6' },
  { name: 'Mid Cap', value: 25, color: '#8B5CF6' },
  { name: 'Small Cap', value: 20, color: '#10B981' },
  { name: 'Hybrid', value: 10, color: '#F59E0B' }
]

const fadeInUp = {
  initial: { opacity: 0, y: 60 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.6 }
}

export default function DashboardPage() {
  const { user, userData, loading: authLoading } = useAuth()
  const [portfolioSummary, setPortfolioSummary] = useState<PortfolioSummary | null>(null)
  const [portfolios, setPortfolios] = useState<Portfolio[]>([])
  const [wishlist, setWishlist] = useState<WishlistItem[]>([])
  const [recentActivity, setRecentActivity] = useState<RecentActivity[]>([])
  const [portfolioData, setPortfolioData] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (user && !authLoading) {
      fetchDashboardData()
    }
  }, [user, authLoading])

  const fetchDashboardData = async () => {
    setLoading(true)
    try {
      // Fetch all dashboard data in parallel
      await Promise.all([
        fetchPortfolioData(),
        fetchWishlistData(),
        fetchRecentActivity()
      ])
    } catch (error) {
      console.error('Error fetching dashboard data:', error)
      toast.error('Failed to load dashboard data')
    } finally {
      setLoading(false)
    }
  }

  const fetchPortfolioData = async () => {
    try {
      const response = await fetch(`/api/portfolio?userId=${user?.uid}`)
      if (response.ok) {
        const data = await response.json()
        setPortfolios(data.portfolios || [])
        setPortfolioSummary(data.summary || {
          totalInvestment: 0,
          totalCurrentValue: 0,
          totalProfitLoss: 0,
          totalProfitLossPercentage: 0,
          totalFunds: 0
        })
        
        // Generate dynamic portfolio performance data
        if (data.portfolios?.length > 0) {
          generatePortfolioChart(data.summary)
        }
      }
    } catch (error) {
      console.error('Error fetching portfolio:', error)
    }
  }

  const fetchWishlistData = async () => {
    try {
      const response = await fetch(`/api/wishlist?userId=${user?.uid}`)
      if (response.ok) {
        const data = await response.json()
        setWishlist(data.wishlist || [])
      }
    } catch (error) {
      console.error('Error fetching wishlist:', error)
    }
  }

  const fetchRecentActivity = async () => {
    try {
      // Mock recent activity - in real app, this would be an API call
      const mockActivity: RecentActivity[] = [
        {
          id: '1',
          type: 'investment',
          fundName: 'SBI Small Cap Fund Direct Growth',
          amount: 5000,
          date: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000)
        },
        {
          id: '2',
          type: 'wishlist',
          fundName: 'ICICI Prudential Technology Fund Direct Growth',
          date: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000)
        }
      ]
      setRecentActivity(mockActivity)
    } catch (error) {
      console.error('Error fetching recent activity:', error)
    }
  }

  const generatePortfolioChart = (summary: PortfolioSummary) => {
    // Generate dynamic chart data based on actual portfolio
    const currentValue = summary.totalCurrentValue
    const investment = summary.totalInvestment
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
    
    const chartData = months.map((month, index) => {
      // Simulate growth over time
      const progress = (index + 1) / 12
      const value = investment + (currentValue - investment) * progress
      // Add some realistic fluctuation
      const fluctuation = Math.sin(index * 0.5) * (investment * 0.05)
      return {
        month,
        value: Math.max(value + fluctuation, investment * 0.8)
      }
    })
    
    setPortfolioData(chartData)
  }

  // Show loading screen while checking authentication
  if (authLoading) {
    return <FullPageLoading message="Authenticating..." />
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100">
        <Navbar />
        <div className="flex items-center justify-center min-h-[60vh]">
          <Card className="p-8 text-center">
            <CardTitle className="mb-4">Authentication Required</CardTitle>
            <CardDescription className="mb-6">
              Please sign in to access your dashboard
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
        {/* Welcome Section */}
        <motion.div
          initial="initial"
          animate="animate"
          variants={fadeInUp}
          className="mb-8"
        >
          <h1 className="text-3xl md:text-4xl font-bold text-gray-900 mb-2">
            Welcome back, {userData?.displayName || user.displayName}! 👋
          </h1>
          <p className="text-gray-600">
            Here's an overview of your mutual fund investments
          </p>
        </motion.div>

        {/* Quick Stats */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            {Array.from({ length: 4 }).map((_, i) => (
              <LoadingCard key={i} className="h-32" />
            ))}
          </div>
        ) : portfolioSummary ? (
          <motion.div
            initial="initial"
            animate="animate"
            variants={fadeInUp}
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8"
          >
            <Card className="card-hover bg-white/80 backdrop-blur-sm border-0 shadow-lg">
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
                    <DollarSign className="h-6 w-6 text-blue-600" />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="card-hover bg-white/80 backdrop-blur-sm border-0 shadow-lg">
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

            <Card className="card-hover bg-white/80 backdrop-blur-sm border-0 shadow-lg">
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

            <Card className="card-hover bg-white/80 backdrop-blur-sm border-0 shadow-lg">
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
                    <BarChart3 className="h-6 w-6 text-purple-600" />
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        ) : null}

        <div className="grid lg:grid-cols-3 gap-8">
          {/* Portfolio Performance Chart */}
          <motion.div
            initial="initial"
            animate="animate"
            variants={fadeInUp}
            className="lg:col-span-2"
          >
            <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg">
              <CardHeader>
                <CardTitle className="flex items-center">
                  <TrendingUp className="h-5 w-5 mr-2 text-green-600" />
                  Portfolio Performance
                </CardTitle>
                <CardDescription>
                  Your investment growth over the last 12 months
                </CardDescription>
              </CardHeader>
              <CardContent>
                {loading ? (
                  <ChartSkeleton />
                ) : portfolioData.length > 0 ? (
                  <div className="h-80">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={portfolioData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                        <XAxis 
                          dataKey="month" 
                          stroke="#666"
                          fontSize={12}
                        />
                        <YAxis 
                          stroke="#666"
                          fontSize={12}
                          tickFormatter={(value) => formatNumber(value)}
                        />
                        <Tooltip 
                          formatter={(value) => [formatCurrency(value as number), 'Portfolio Value']}
                          labelStyle={{ color: '#666' }}
                          contentStyle={{ 
                            backgroundColor: 'white', 
                            border: '1px solid #e5e7eb',
                            borderRadius: '8px'
                          }}
                        />
                        <Line 
                          type="monotone" 
                          dataKey="value" 
                          stroke="#3B82F6" 
                          strokeWidth={3}
                          dot={{ fill: '#3B82F6', strokeWidth: 2, r: 4 }}
                          activeDot={{ r: 6, stroke: '#3B82F6', strokeWidth: 2 }}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                ) : (
                  <div className="h-80 flex items-center justify-center text-gray-500">
                    <div className="text-center">
                      <BarChart3 className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                      <p>No portfolio data available</p>
                      <p className="text-sm">Start investing to see your performance</p>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </motion.div>

          {/* Wishlist */}
          <motion.div
            initial="initial"
            animate="animate"
            variants={fadeInUp}
          >
            <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="flex items-center">
                      <Heart className="h-5 w-5 mr-2 text-red-500" />
                      My Wishlist
                    </CardTitle>
                    <CardDescription>
                      Funds you're interested in
                    </CardDescription>
                  </div>
                  <Link href="/funds">
                    <Button variant="outline" size="sm">
                      <PlusCircle className="h-4 w-4 mr-2" />
                      Add More
                    </Button>
                  </Link>
                </div>
              </CardHeader>
              <CardContent>
                {loading ? (
                  <div className="space-y-3">
                    {Array.from({ length: 4 }).map((_, i) => (
                      <div key={i} className="h-12 bg-gray-200 rounded animate-pulse"></div>
                    ))}
                  </div>
                ) : wishlist.length > 0 ? (
                  <div className="space-y-3 max-h-64 overflow-y-auto">
                    {wishlist.slice(0, 6).map((item, index) => (
                      <div key={index} className="flex items-center justify-between p-3 bg-gray-50/50 rounded-lg hover:bg-gray-100/50 transition-colors">
                        <div className="flex-1">
                          <h4 className="font-medium text-gray-900 text-sm leading-tight">
                            {item.fundName}
                          </h4>
                          {item.schemeCode && (
                            <p className="text-xs text-gray-500 mt-1">
                              {item.schemeCode}
                            </p>
                          )}
                        </div>
                        <div className="flex items-center gap-2 ml-2">
                          <Link href={`/funds/${item.fundId}`}>
                            <Button variant="ghost" size="sm">
                              <Eye className="h-4 w-4" />
                            </Button>
                          </Link>
                        </div>
                      </div>
                    ))}
                    {wishlist.length > 6 && (
                      <div className="text-center pt-2">
                        <Link href="/funds">
                          <Button variant="ghost" size="sm" className="text-blue-600">
                            View all {wishlist.length} items
                          </Button>
                        </Link>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <Heart className="h-12 w-12 mx-auto mb-3 text-gray-300" />
                    <p className="text-gray-600 mb-2">No items in wishlist</p>
                    <p className="text-sm text-gray-500 mb-4">
                      Add funds to track them easily
                    </p>
                    <Link href="/funds">
                      <Button size="sm" variant="outline">
                        <PlusCircle className="h-4 w-4 mr-2" />
                        Explore Funds
                      </Button>
                    </Link>
                  </div>
                )}
              </CardContent>
            </Card>
          </motion.div>
        </div>

        {/* Recent Holdings and Activity */}
        <div className="grid lg:grid-cols-3 gap-8 mt-8">
          {/* Recent Holdings */}
          <motion.div
            initial="initial"
            animate="animate"
            variants={fadeInUp}
            className="lg:col-span-2"
          >
            <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg">
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="flex items-center">
                    <BarChart3 className="h-5 w-5 mr-2 text-blue-600" />
                    Your Holdings
                  </CardTitle>
                  <CardDescription>
                    Overview of your mutual fund investments
                  </CardDescription>
                </div>
                <div className="flex gap-2">
                  <Link href="/funds">
                    <Button variant="outline" size="sm">
                      <PlusCircle className="h-4 w-4 mr-2" />
                      Add Investment
                    </Button>
                  </Link>
                  <Link href="/portfolio">
                    <Button size="sm">
                      <Eye className="h-4 w-4 mr-2" />
                      View All
                    </Button>
                  </Link>
                </div>
              </CardHeader>
              <CardContent>
                {loading ? (
                  <TableSkeleton rows={5} columns={5} />
                ) : portfolios.length > 0 ? (
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead>
                        <tr className="border-b border-gray-200">
                          <th className="text-left py-3 px-4 font-medium text-gray-600">Fund Name</th>
                          <th className="text-right py-3 px-4 font-medium text-gray-600">Invested</th>
                          <th className="text-right py-3 px-4 font-medium text-gray-600">Current Value</th>
                          <th className="text-right py-3 px-4 font-medium text-gray-600">P&L</th>
                          <th className="text-right py-3 px-4 font-medium text-gray-600">Units</th>
                        </tr>
                      </thead>
                      <tbody>
                        {portfolios.slice(0, 5).map((portfolio, index) => (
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
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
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
                )}
              </CardContent>
            </Card>
          </motion.div>

          {/* Recent Activity */}
          <motion.div
            initial="initial"
            animate="animate"
            variants={fadeInUp}
          >
            <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg">
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Activity className="h-5 w-5 mr-2 text-purple-600" />
                  Recent Activity
                </CardTitle>
                <CardDescription>
                  Your latest transactions and updates
                </CardDescription>
              </CardHeader>
              <CardContent>
                {loading ? (
                  <div className="space-y-3">
                    {Array.from({ length: 4 }).map((_, i) => (
                      <div key={i} className="h-16 bg-gray-200 rounded animate-pulse"></div>
                    ))}
                  </div>
                ) : recentActivity.length > 0 ? (
                  <div className="space-y-4">
                    {recentActivity.map((activity, index) => (
                      <div key={index} className="flex items-start gap-3 p-3 bg-gray-50/50 rounded-lg">
                        <div className={`p-2 rounded-full ${
                          activity.type === 'investment' ? 'bg-green-100' :
                          activity.type === 'redemption' ? 'bg-red-100' : 'bg-blue-100'
                        }`}>
                          {activity.type === 'investment' ? (
                            <TrendingUp className={`h-4 w-4 ${
                              activity.type === 'investment' ? 'text-green-600' :
                              activity.type === 'redemption' ? 'text-red-600' : 'text-blue-600'
                            }`} />
                          ) : activity.type === 'redemption' ? (
                            <TrendingDown className="h-4 w-4 text-red-600" />
                          ) : (
                            <Heart className="h-4 w-4 text-blue-600" />
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-gray-900">
                            {activity.type === 'investment' ? 'Investment' :
                             activity.type === 'redemption' ? 'Redemption' : 'Added to Wishlist'}
                          </p>
                          <p className="text-sm text-gray-600 truncate">
                            {activity.fundName}
                          </p>
                          {activity.amount && (
                            <p className="text-sm font-medium text-green-600">
                              {formatCurrency(activity.amount)}
                            </p>
                          )}
                          <p className="text-xs text-gray-500">
                            {activity.date.toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <Activity className="h-12 w-12 mx-auto mb-3 text-gray-300" />
                    <p className="text-gray-600 mb-2">No recent activity</p>
                    <p className="text-sm text-gray-500">
                      Your transactions will appear here
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>
          </motion.div>
        </div>

        {/* Quick Actions */}
        <motion.div
          initial="initial"
          animate="animate"
          variants={fadeInUp}
          className="mt-8 grid md:grid-cols-3 gap-6"
        >
          <Link href="/funds">
            <Card className="card-hover bg-gradient-to-br from-blue-500 to-blue-600 text-white border-0 shadow-lg cursor-pointer">
              <CardContent className="p-6">
                <div className="flex items-center">
                  <PlusCircle className="h-8 w-8 mr-4" />
                  <div>
                    <h3 className="font-semibold">Explore Funds</h3>
                    <p className="text-blue-100 text-sm">Discover new investment opportunities</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </Link>

          <Link href="/portfolio">
            <Card className="card-hover bg-gradient-to-br from-purple-500 to-purple-600 text-white border-0 shadow-lg cursor-pointer">
              <CardContent className="p-6">
                <div className="flex items-center">
                  <BarChart3 className="h-8 w-8 mr-4" />
                  <div>
                    <h3 className="font-semibold">Manage Portfolio</h3>
                    <p className="text-purple-100 text-sm">Track and manage your investments</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </Link>

          <Link href="/markets">
            <Card className="card-hover bg-gradient-to-br from-green-500 to-green-600 text-white border-0 shadow-lg cursor-pointer">
              <CardContent className="p-6">
                <div className="flex items-center">
                  <TrendingUp className="h-8 w-8 mr-4" />
                  <div>
                    <h3 className="font-semibold">Market Insights</h3>
                    <p className="text-green-100 text-sm">Stay updated with market trends</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </Link>
        </motion.div>
      </div>
    </div>
  )
}
