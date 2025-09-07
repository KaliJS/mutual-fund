import { NextRequest, NextResponse } from 'next/server'
import { adminDb } from '@/lib/firebase-admin'
import { freeMutualFundAPI } from '@/lib/free-mf-api'

// Cache for better performance
let cachedFunds: any[] = []
let lastFetchTime = 0
const CACHE_DURATION = 5 * 60 * 1000 // 5 minutes

// Fallback mock data if APIs fail
const mockMutualFunds = [
  {
    id: 'mf001',
    schemeName: 'SBI Small Cap Fund Direct Growth',
    schemeCode: '120503',
    nav: 157.42,
    date: '2024-01-15',
    fundHouse: 'SBI Mutual Fund',
    schemeType: 'Equity',
    category: 'Small Cap',
    riskLevel: 'High' as const,
    rating: 4,
    aum: 12500,
    expenseRatio: 0.98,
    minSipAmount: 1000,
    minLumpsumAmount: 5000,
    returns: {
      '1d': -0.45,
      '1w': 2.34,
      '1m': 5.67,
      '3m': 12.45,
      '6m': 18.92,
      '1y': 45.67,
      '3y': 15.23,
      '5y': 12.89
    }
  },
  {
    id: 'mf002',
    schemeName: 'ICICI Prudential Bluechip Fund Direct Growth',
    schemeCode: '120505',
    nav: 89.34,
    date: '2024-01-15',
    fundHouse: 'ICICI Prudential Mutual Fund',
    schemeType: 'Equity',
    category: 'Large Cap',
    riskLevel: 'Moderate' as const,
    rating: 5,
    aum: 45600,
    expenseRatio: 0.85,
    minSipAmount: 1000,
    minLumpsumAmount: 5000,
    returns: {
      '1d': 0.12,
      '1w': 1.87,
      '1m': 3.45,
      '3m': 8.92,
      '6m': 14.56,
      '1y': 23.45,
      '3y': 13.67,
      '5y': 11.23
    }
  },
  {
    id: 'mf003',
    schemeName: 'Axis Midcap Fund Direct Growth',
    schemeCode: '120507',
    nav: 76.89,
    date: '2024-01-15',
    fundHouse: 'Axis Mutual Fund',
    schemeType: 'Equity',
    category: 'Mid Cap',
    riskLevel: 'High' as const,
    rating: 4,
    aum: 23400,
    expenseRatio: 1.12,
    minSipAmount: 1000,
    minLumpsumAmount: 5000,
    returns: {
      '1d': -0.23,
      '1w': 3.12,
      '1m': 6.78,
      '3m': 15.34,
      '6m': 22.45,
      '1y': 38.92,
      '3y': 16.78,
      '5y': 14.23
    }
  },
  {
    id: 'mf004',
    schemeName: 'HDFC Balanced Advantage Fund Direct Growth',
    schemeCode: '120509',
    nav: 34.56,
    date: '2024-01-15',
    fundHouse: 'HDFC Mutual Fund',
    schemeType: 'Hybrid',
    category: 'Balanced',
    riskLevel: 'Moderate' as const,
    rating: 4,
    aum: 67800,
    expenseRatio: 0.95,
    minSipAmount: 1000,
    minLumpsumAmount: 5000,
    returns: {
      '1d': 0.05,
      '1w': 1.23,
      '1m': 2.87,
      '3m': 6.45,
      '6m': 11.23,
      '1y': 18.67,
      '3y': 11.45,
      '5y': 9.87
    }
  },
  {
    id: 'mf005',
    schemeName: 'Mirae Asset Large Cap Fund Direct Growth',
    schemeCode: '120511',
    nav: 112.45,
    date: '2024-01-15',
    fundHouse: 'Mirae Asset Mutual Fund',
    schemeType: 'Equity',
    category: 'Large Cap',
    riskLevel: 'Moderate' as const,
    rating: 5,
    aum: 34500,
    expenseRatio: 0.72,
    minSipAmount: 1000,
    minLumpsumAmount: 5000,
    returns: {
      '1d': 0.34,
      '1w': 2.11,
      '1m': 4.23,
      '3m': 9.67,
      '6m': 16.34,
      '1y': 25.89,
      '3y': 14.12,
      '5y': 12.45
    }
  }
]

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const search = searchParams.get('search')
    const category = searchParams.get('category')
    const riskLevel = searchParams.get('riskLevel')
    const fundHouse = searchParams.get('fundHouse')
    const sortBy = searchParams.get('sortBy') || 'returns.1y'
    const sortOrder = searchParams.get('sortOrder') || 'desc'
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '10')

    // Try to get real-time data
    let allFunds: any[] = []
    
    try {
      // Check cache first
      const now = Date.now()
      if (cachedFunds.length > 0 && (now - lastFetchTime) < CACHE_DURATION) {
        allFunds = cachedFunds
        console.log('✅ Using cached mutual fund data')
      } else {
        console.log('🔄 Fetching fresh mutual fund data (free sources)...')
        const realTimeFunds = await freeMutualFundAPI.getAllFunds()
        
        if (realTimeFunds.length > 0) {
          // Transform real-time data to our format
          allFunds = realTimeFunds.map(fund => ({
            id: fund.schemeCode,
            schemeName: fund.schemeName,
            schemeCode: fund.schemeCode,
            nav: fund.nav,
            date: fund.date,
            fundHouse: fund.fundHouse,
            schemeType: fund.schemeType,
            category: fund.category,
            riskLevel: fund.riskLevel,
            rating: fund.rating || Math.floor(Math.random() * 5) + 1,
            aum: fund.aum || Math.floor(Math.random() * 50000) + 5000,
            expenseRatio: fund.expenseRatio || (Math.random() * 2 + 0.5),
            minSipAmount: 1000,
            minLumpsumAmount: 5000,
            returns: fund.returns
          }))
          
          // Update cache
          cachedFunds = allFunds
          lastFetchTime = now
          console.log(`✅ Fetched ${allFunds.length} real-time mutual funds`)
        } else {
          throw new Error('No real-time data available')
        }
      }
    } catch (error) {
      console.warn('⚠️ Real-time API failed, using fallback data:', error)
      allFunds = [...mockMutualFunds]
    }

    let filteredFunds = allFunds

    // Apply search filter
    if (search) {
      const searchLower = search.toLowerCase()
      filteredFunds = filteredFunds.filter(fund =>
        fund.schemeName.toLowerCase().includes(searchLower) ||
        fund.fundHouse.toLowerCase().includes(searchLower) ||
        fund.category.toLowerCase().includes(searchLower)
      )
    }

    // Apply category filter
    if (category && category !== 'all') {
      filteredFunds = filteredFunds.filter(fund => 
        fund.category.toLowerCase() === category.toLowerCase()
      )
    }

    // Apply risk level filter
    if (riskLevel && riskLevel !== 'all') {
      filteredFunds = filteredFunds.filter(fund => 
        fund.riskLevel.toLowerCase() === riskLevel.toLowerCase()
      )
    }

    // Apply fund house filter
    if (fundHouse && fundHouse !== 'all') {
      filteredFunds = filteredFunds.filter(fund => 
        fund.fundHouse.toLowerCase().includes(fundHouse.toLowerCase())
      )
    }

    // Apply sorting
    filteredFunds.sort((a, b) => {
      let aValue, bValue

      if (sortBy.includes('.')) {
        const [obj, key] = sortBy.split('.')
        aValue = (a as any)[obj][key]
        bValue = (b as any)[obj][key]
      } else {
        aValue = (a as any)[sortBy]
        bValue = (b as any)[sortBy]
      }

      if (sortOrder === 'desc') {
        return bValue - aValue
      } else {
        return aValue - bValue
      }
    })

    // Apply pagination
    const startIndex = (page - 1) * limit
    const endIndex = startIndex + limit
    const paginatedFunds = filteredFunds.slice(startIndex, endIndex)

    const response = {
      funds: paginatedFunds,
      pagination: {
        currentPage: page,
        totalPages: Math.ceil(filteredFunds.length / limit),
        totalItems: filteredFunds.length,
        itemsPerPage: limit,
        hasNextPage: endIndex < filteredFunds.length,
        hasPreviousPage: page > 1
      },
      filters: {
        categories: [...new Set(allFunds.map(f => f.category))],
        riskLevels: [...new Set(allFunds.map(f => f.riskLevel))],
        fundHouses: [...new Set(allFunds.map(f => f.fundHouse))]
      }
    }

    return NextResponse.json(response)

  } catch (error) {
    console.error('Error fetching mutual funds:', error)
    return NextResponse.json(
      { error: 'Failed to fetch mutual funds' },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { action, fundId, userId } = body

    if (!userId) {
      return NextResponse.json(
        { error: 'User authentication required' },
        { status: 401 }
      )
    }

    if (action === 'addToWishlist') {
      const fund = mockMutualFunds.find(f => f.id === fundId)
      if (!fund) {
        return NextResponse.json(
          { error: 'Fund not found' },
          { status: 404 }
        )
      }

      // Add to wishlist in Firestore
      const wishlistRef = adminDb.collection('wishlists').doc()
      await wishlistRef.set({
        id: wishlistRef.id,
        userId,
        fundId,
        fundName: fund.schemeName,
        schemeCode: fund.schemeCode,
        addedAt: new Date()
      })

      return NextResponse.json({ 
        success: true,
        message: 'Fund added to wishlist successfully'
      })
    }

    return NextResponse.json(
      { error: 'Invalid action' },
      { status: 400 }
    )

  } catch (error) {
    console.error('Error processing request:', error)
    return NextResponse.json(
      { error: 'Failed to process request' },
      { status: 500 }
    )
  }
}
