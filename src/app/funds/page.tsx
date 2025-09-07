'use client'

import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { 
  Search, 
  Filter, 
  Heart, 
  Plus, 
  TrendingUp, 
  TrendingDown,
  Star,
  ArrowUpRight,
  ArrowDownRight,
  Eye,
  Info
} from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useAuth } from '@/lib/auth-context'
import { formatCurrency, formatPercentage, getRiskLevelColor, getReturnColor } from '@/lib/utils'
import Navbar from '@/components/navbar'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { MutualFund } from '@/types'
import Link from 'next/link'

const fadeInUp = {
  initial: { opacity: 0, y: 60 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.6 }
}

const staggerContainer = {
  animate: {
    transition: {
      staggerChildren: 0.1
    }
  }
}

export default function FundsPage() {
  const { user } = useAuth()
  const [funds, setFunds] = useState<MutualFund[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [riskFilter, setRiskFilter] = useState('all')
  const [sortBy, setSortBy] = useState('returns.1y')
  const [wishlist, setWishlist] = useState<string[]>([])

  useEffect(() => {
    fetchFunds()
    if (user) {
      fetchWishlist()
    }
  }, [searchQuery, categoryFilter, riskFilter, sortBy, user])

  const fetchFunds = async () => {
    try {
      setLoading(true)
      const params = new URLSearchParams({
        ...(searchQuery && { search: searchQuery }),
        ...(categoryFilter !== 'all' && { category: categoryFilter }),
        ...(riskFilter !== 'all' && { riskLevel: riskFilter }),
        sortBy,
        sortOrder: 'desc'
      })

      const response = await fetch(`/api/mutual-funds?${params}`)
      const data = await response.json()

      if (response.ok) {
        setFunds(data.funds)
      }
    } catch (error) {
      console.error('Error fetching funds:', error)
    } finally {
      setLoading(false)
    }
  }

  const fetchWishlist = async () => {
    if (!user) return
    
    try {
      const response = await fetch(`/api/wishlist?userId=${user.uid}`)
      const data = await response.json()
      
      if (response.ok) {
        setWishlist(data.wishlist.map((item: any) => item.fundId))
      }
    } catch (error) {
      console.error('Error fetching wishlist:', error)
    }
  }

  const toggleWishlist = async (fund: MutualFund) => {
    if (!user) {
      // Redirect to login or show modal
      return
    }

    try {
      const isInWishlist = wishlist.includes(fund.id)
      
      if (isInWishlist) {
        // Remove from wishlist
        const response = await fetch(`/api/wishlist?userId=${user.uid}&fundId=${fund.id}`, {
          method: 'DELETE'
        })
        
        if (response.ok) {
          setWishlist(prev => prev.filter(id => id !== fund.id))
        }
      } else {
        // Add to wishlist
        const response = await fetch('/api/wishlist', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            userId: user.uid,
            fundId: fund.id,
            fundName: fund.schemeName,
            schemeCode: fund.schemeCode
          })
        })
        
        if (response.ok) {
          setWishlist(prev => [...prev, fund.id])
        }
      }
    } catch (error) {
      console.error('Error updating wishlist:', error)
    }
  }

  const renderStars = (rating: number = 0) => {
    return (
      <div className="flex items-center">
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            className={`h-4 w-4 ${
              star <= rating ? 'text-yellow-400 fill-current' : 'text-gray-300'
            }`}
          />
        ))}
        <span className="ml-1 text-sm text-gray-600">({rating || 'N/A'})</span>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100">
      <Navbar />
      
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <motion.div
          initial="initial"
          animate="animate"
          variants={fadeInUp}
          className="mb-8"
        >
          <h1 className="text-3xl md:text-4xl font-bold text-gray-900 mb-2">
            Explore Mutual Funds 📈
          </h1>
          <p className="text-gray-600">
            Discover and invest in top-performing mutual funds across different categories
          </p>
        </motion.div>

        {/* Filters */}
        <motion.div
          initial="initial"
          animate="animate"
          variants={fadeInUp}
          className="mb-8"
        >
          <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg">
            <CardContent className="p-6">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                  <Input
                    placeholder="Search funds..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-10"
                  />
                </div>
                
                <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                  <SelectTrigger>
                    <SelectValue placeholder="Category" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Categories</SelectItem>
                    <SelectItem value="Large Cap">Large Cap</SelectItem>
                    <SelectItem value="Mid Cap">Mid Cap</SelectItem>
                    <SelectItem value="Small Cap">Small Cap</SelectItem>
                    <SelectItem value="Balanced">Balanced</SelectItem>
                  </SelectContent>
                </Select>

                <Select value={riskFilter} onValueChange={setRiskFilter}>
                  <SelectTrigger>
                    <SelectValue placeholder="Risk Level" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Risk Levels</SelectItem>
                    <SelectItem value="Low">Low Risk</SelectItem>
                    <SelectItem value="Moderate">Moderate Risk</SelectItem>
                    <SelectItem value="High">High Risk</SelectItem>
                  </SelectContent>
                </Select>

                <Select value={sortBy} onValueChange={setSortBy}>
                  <SelectTrigger>
                    <SelectValue placeholder="Sort by" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="returns.1y">1 Year Returns</SelectItem>
                    <SelectItem value="returns.3y">3 Year Returns</SelectItem>
                    <SelectItem value="returns.5y">5 Year Returns</SelectItem>
                    <SelectItem value="nav">NAV</SelectItem>
                    <SelectItem value="aum">Fund Size</SelectItem>
                    <SelectItem value="rating">Rating</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Funds Grid */}
        <motion.div
          initial="initial"
          animate="animate"
          variants={staggerContainer}
          className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6"
        >
          {funds.map((fund, index) => (
            <motion.div
              key={fund.id}
              variants={fadeInUp}
              className="group"
            >
              <Card className="h-full card-hover bg-white/80 backdrop-blur-sm border-0 shadow-lg group-hover:shadow-xl transition-all duration-300">
                <CardHeader className="pb-4">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <CardTitle className="text-lg font-semibold text-gray-900 line-clamp-2 mb-2">
                        {fund.schemeName}
                      </CardTitle>
                      <CardDescription className="text-sm text-gray-600">
                        {fund.fundHouse}
                      </CardDescription>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => toggleWishlist(fund)}
                      className="ml-2"
                    >
                      <Heart 
                        className={`h-4 w-4 ${
                          wishlist.includes(fund.id) 
                            ? 'text-red-500 fill-current' 
                            : 'text-gray-400'
                        }`} 
                      />
                    </Button>
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getRiskLevelColor(fund.riskLevel)}`}>
                      {fund.riskLevel} Risk
                    </span>
                    {renderStars(fund.rating)}
                  </div>
                </CardHeader>

                <CardContent className="space-y-4">
                  {/* NAV and Fund Details */}
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm text-gray-600">Current NAV</p>
                      <p className="text-lg font-semibold text-gray-900">
                        {formatCurrency(fund.nav)}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600">Category</p>
                      <p className="text-sm font-medium text-gray-900">
                        {fund.category}
                      </p>
                    </div>
                  </div>

                  {/* Returns */}
                  <div>
                    <p className="text-sm text-gray-600 mb-2">Returns</p>
                    <div className="grid grid-cols-3 gap-2 text-sm">
                      <div className="text-center">
                        <p className="text-gray-500">1Y</p>
                        <p className={`font-medium ${getReturnColor(fund.returns['1y'])}`}>
                          {formatPercentage(fund.returns['1y'])}
                        </p>
                      </div>
                      <div className="text-center">
                        <p className="text-gray-500">3Y</p>
                        <p className={`font-medium ${getReturnColor(fund.returns['3y'])}`}>
                          {formatPercentage(fund.returns['3y'])}
                        </p>
                      </div>
                      <div className="text-center">
                        <p className="text-gray-500">5Y</p>
                        <p className={`font-medium ${getReturnColor(fund.returns['5y'])}`}>
                          {formatPercentage(fund.returns['5y'])}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Fund Metrics */}
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <p className="text-gray-600">Expense Ratio</p>
                      <p className="font-medium">{fund.expenseRatio}%</p>
                    </div>
                    <div>
                      <p className="text-gray-600">Min SIP</p>
                      <p className="font-medium">{formatCurrency(fund.minSipAmount || 0)}</p>
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div className="pt-4">
                    <Link href={`/funds/${fund.id}`} className="w-full">
                      <Button variant="outline" size="sm" className="w-full">
                        <Eye className="h-4 w-4 mr-2" />
                        View Details
                      </Button>
                    </Link>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </motion.div>

        {/* Loading State */}
        {loading && (
          <div className="flex justify-center py-12">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          </div>
        )}

        {/* Empty State */}
        {!loading && funds.length === 0 && (
          <motion.div
            initial="initial"
            animate="animate"
            variants={fadeInUp}
            className="text-center py-12"
          >
            <Card className="max-w-md mx-auto bg-white/80 backdrop-blur-sm border-0 shadow-lg">
              <CardContent className="p-8">
                <Search className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <CardTitle className="mb-2">No funds found</CardTitle>
                <CardDescription>
                  Try adjusting your search criteria or filters to find more funds.
                </CardDescription>
              </CardContent>
            </Card>
          </motion.div>
        )}

        {/* Fund Categories Info */}
        <motion.div
          initial="initial"
          animate="animate"
          variants={fadeInUp}
          className="mt-12"
        >
          <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg">
            <CardHeader>
              <CardTitle className="flex items-center">
                <Info className="h-5 w-5 mr-2 text-blue-600" />
                Fund Categories Guide
              </CardTitle>
              <CardDescription>
                Understanding different types of mutual funds
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
                <div>
                  <h4 className="font-semibold text-gray-900 mb-2">Large Cap</h4>
                  <p className="text-sm text-gray-600">
                    Invest in large, established companies. Lower risk, steady returns.
                  </p>
                </div>
                <div>
                  <h4 className="font-semibold text-gray-900 mb-2">Mid Cap</h4>
                  <p className="text-sm text-gray-600">
                    Invest in medium-sized companies. Moderate risk, potential for higher growth.
                  </p>
                </div>
                <div>
                  <h4 className="font-semibold text-gray-900 mb-2">Small Cap</h4>
                  <p className="text-sm text-gray-600">
                    Invest in smaller companies. Higher risk, potential for highest returns.
                  </p>
                </div>
                <div>
                  <h4 className="font-semibold text-gray-900 mb-2">Balanced</h4>
                  <p className="text-sm text-gray-600">
                    Mix of equity and debt. Balanced risk-return profile.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </div>
  )
}
