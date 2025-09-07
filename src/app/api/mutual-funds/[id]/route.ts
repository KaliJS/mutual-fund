import { NextRequest, NextResponse } from 'next/server'
import { indianMutualFundAPI } from '@/lib/indian-mf-api'

// Mock detailed mutual fund data (fallback)
const getMockFundDetails = (id: string) => {
  const baseFunds: Record<string, any> = {
    'mf001': {
      id: 'mf001',
      schemeName: 'SBI Small Cap Fund Direct Growth',
      schemeCode: '120503',
      nav: 157.42,
      date: '2024-01-15',
      fundHouse: 'SBI Mutual Fund',
      schemeType: 'Equity',
      category: 'Small Cap',
      subCategory: 'Small Cap Fund',
      riskLevel: 'High',
      rating: 4,
      aum: 12500,
      expenseRatio: 0.98,
      minSipAmount: 1000,
      minLumpsumAmount: 5000,
      exitLoad: '1% if redeemed before 1 year',
      lockInPeriod: 'None',
      fundManager: 'Sohini Andani',
      inceptionDate: '2013-04-10',
      benchmark: 'S&P BSE 250 SmallCap Total Return Index',
      returns: {
        '1d': -0.45,
        '1w': 2.34,
        '1m': 5.67,
        '3m': 12.45,
        '6m': 18.92,
        '1y': 45.67,
        '3y': 15.23,
        '5y': 12.89
      },
      portfolioComposition: {
        equity: 95.2,
        cash: 4.8,
        debt: 0
      },
      sectorAllocation: [
        { sector: 'Healthcare', percentage: 18.5 },
        { sector: 'Technology', percentage: 16.2 },
        { sector: 'Financial Services', percentage: 14.8 },
        { sector: 'Consumer Goods', percentage: 12.3 },
        { sector: 'Industrial', percentage: 10.7 },
        { sector: 'Others', percentage: 27.5 }
      ],
      topHoldings: [
        { company: 'Metropolis Healthcare Ltd', percentage: 3.2 },
        { company: 'Dixon Technologies Ltd', percentage: 2.8 },
        { company: 'Radico Khaitan Ltd', percentage: 2.6 },
        { company: 'Apar Industries Ltd', percentage: 2.4 },
        { company: 'Lemon Tree Hotels Ltd', percentage: 2.3 }
      ],
      historicalNav: generateHistoricalNav(157.42, 365),
      documents: [
        { name: 'Scheme Information Document', url: '#' },
        { name: 'Annual Report', url: '#' },
        { name: 'Half Yearly Report', url: '#' },
        { name: 'Portfolio Disclosure', url: '#' }
      ]
    }
  }

  return baseFunds[id] || null
}

function generateHistoricalNav(currentNav: number, days: number) {
  const data = []
  const today = new Date()
  
  for (let i = days; i >= 0; i--) {
    const date = new Date(today)
    date.setDate(date.getDate() - i)
    
    // Generate some realistic variation
    const variation = (Math.random() - 0.5) * 0.1 // ±5% variation
    const dayVariation = Math.sin(i / 30) * 0.05 // Some cyclical variation
    const nav = currentNav * (1 + variation + dayVariation - (i * 0.0001))
    
    data.push({
      date: date.toISOString().split('T')[0],
      nav: Math.max(nav, 1) // Ensure NAV doesn't go below 1
    })
  }
  
  return data
}

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params
    
    // Try to get real-time fund data first
    let fund = null
    
    try {
      console.log(`🔄 Fetching real-time data for fund: ${id}`)
      const realTimeFund = await indianMutualFundAPI.getFundBySchemeCode(id)
      
      if (realTimeFund) {
        // Get historical data
        const historicalData = await indianMutualFundAPI.getHistoricalData(id, '1y')
        
        fund = {
          id: realTimeFund.schemeCode,
          schemeName: realTimeFund.schemeName,
          schemeCode: realTimeFund.schemeCode,
          nav: realTimeFund.nav,
          date: realTimeFund.date,
          fundHouse: realTimeFund.fundHouse,
          schemeType: realTimeFund.schemeType,
          category: realTimeFund.category,
          subCategory: realTimeFund.category,
          riskLevel: realTimeFund.riskLevel,
          rating: realTimeFund.rating || Math.floor(Math.random() * 5) + 1,
          aum: realTimeFund.aum || Math.floor(Math.random() * 50000) + 5000,
          expenseRatio: realTimeFund.expenseRatio || (Math.random() * 2 + 0.5),
          minSipAmount: 1000,
          minLumpsumAmount: 5000,
          exitLoad: '1% if redeemed before 1 year',
          lockInPeriod: 'None',
          fundManager: 'Fund Manager Name',
          inceptionDate: '2010-01-01',
          benchmark: 'Benchmark Index',
          returns: realTimeFund.returns,
          portfolioComposition: {
            equity: realTimeFund.schemeType === 'Equity' ? 95.2 : 60.0,
            cash: realTimeFund.schemeType === 'Equity' ? 4.8 : 10.0,
            debt: realTimeFund.schemeType === 'Debt' ? 30.0 : 0
          },
          sectorAllocation: [
            { sector: 'Technology', percentage: 20.5 },
            { sector: 'Financial Services', percentage: 18.2 },
            { sector: 'Healthcare', percentage: 15.8 },
            { sector: 'Consumer Goods', percentage: 12.3 },
            { sector: 'Industrial', percentage: 10.7 },
            { sector: 'Others', percentage: 22.5 }
          ],
          topHoldings: [
            { company: 'Top Company 1', percentage: 3.5 },
            { company: 'Top Company 2', percentage: 3.2 },
            { company: 'Top Company 3', percentage: 2.8 },
            { company: 'Top Company 4', percentage: 2.6 },
            { company: 'Top Company 5', percentage: 2.4 }
          ],
          historicalNav: historicalData,
          documents: [
            { name: 'Scheme Information Document', url: '#' },
            { name: 'Annual Report', url: '#' },
            { name: 'Half Yearly Report', url: '#' },
            { name: 'Portfolio Disclosure', url: '#' }
          ]
        }
        
        console.log(`✅ Real-time data fetched for ${fund.schemeName}`)
      }
    } catch (error) {
      console.warn(`⚠️ Real-time API failed for fund ${id}, using fallback:`, error)
    }
    
    // Fallback to mock data if real-time fails
    if (!fund) {
      fund = getMockFundDetails(id)
    }

    if (!fund) {
      return NextResponse.json(
        { error: 'Fund not found' },
        { status: 404 }
      )
    }

    return NextResponse.json({ fund })

  } catch (error) {
    console.error('Error fetching fund details:', error)
    return NextResponse.json(
      { error: 'Failed to fetch fund details' },
      { status: 500 }
    )
  }
}
