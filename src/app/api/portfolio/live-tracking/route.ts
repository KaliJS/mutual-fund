import { NextRequest, NextResponse } from 'next/server'
import { adminDb } from '@/lib/firebase-admin'
import { indianMutualFundAPI } from '@/lib/indian-mf-api'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const userId = searchParams.get('userId')

    if (!userId) {
      return NextResponse.json(
        { error: 'User ID is required' },
        { status: 400 }
      )
    }

    // Get user's portfolio
    const portfolioSnapshot = await adminDb
      .collection('portfolios')
      .where('userId', '==', userId)
      .where('status', '==', 'active')
      .get()

    if (portfolioSnapshot.empty) {
      return NextResponse.json({
        portfolios: [],
        summary: {
          totalInvestment: 0,
          totalCurrentValue: 0,
          totalProfitLoss: 0,
          totalProfitLossPercentage: 0,
          totalFunds: 0
        },
        lastUpdated: new Date().toISOString()
      })
    }

    // Get real-time NAV for all funds in portfolio
    const portfolios = await Promise.all(
      portfolioSnapshot.docs.map(async (doc: any) => {
        const portfolioData = doc.data()
        
        try {
          // Fetch real-time NAV
          const currentFund = await indianMutualFundAPI.getFundBySchemeCode(portfolioData.schemeCode)
          const currentNAV = currentFund?.nav || portfolioData.averageNav
          
          // Calculate current values
          const currentValue = portfolioData.units * currentNAV
          const profitLoss = currentValue - portfolioData.investedAmount
          const profitLossPercentage = (profitLoss / portfolioData.investedAmount) * 100
          
          // Update the portfolio in Firestore with latest values
          await adminDb.collection('portfolios').doc(doc.id).update({
            currentValue,
            profitLoss,
            profitLossPercentage,
            latestNAV: currentNAV,
            updatedAt: new Date()
          })

          return {
            ...portfolioData,
            id: doc.id,
            currentValue,
            profitLoss,
            profitLossPercentage,
            latestNAV: currentNAV,
            dayChange: currentFund?.returns?.['1d'] || 0,
            investmentDate: portfolioData.investmentDate?.toDate(),
            createdAt: portfolioData.createdAt?.toDate(),
            updatedAt: new Date()
          }
        } catch (error) {
          console.error(`Error updating portfolio ${doc.id}:`, error)
          // Return existing data if update fails
          return {
            ...portfolioData,
            id: doc.id,
            investmentDate: portfolioData.investmentDate?.toDate(),
            createdAt: portfolioData.createdAt?.toDate(),
            updatedAt: portfolioData.updatedAt?.toDate()
          }
        }
      })
    )

    // Calculate portfolio summary
    const totalInvestment = portfolios.reduce((sum: number, p: any) => sum + (p.investedAmount || 0), 0)
    const totalCurrentValue = portfolios.reduce((sum: number, p: any) => sum + (p.currentValue || 0), 0)
    const totalProfitLoss = totalCurrentValue - totalInvestment
    const totalProfitLossPercentage = totalInvestment > 0 ? (totalProfitLoss / totalInvestment) * 100 : 0

    // Calculate additional metrics
    const bestPerformer = portfolios.reduce((best, current) => 
      (current.profitLossPercentage || 0) > (best.profitLossPercentage || 0) ? current : best
    )
    
    const worstPerformer = portfolios.reduce((worst, current) => 
      (current.profitLossPercentage || 0) < (worst.profitLossPercentage || 0) ? current : worst
    )

    const summary = {
      totalInvestment,
      totalCurrentValue,
      totalProfitLoss,
      totalProfitLossPercentage,
      totalFunds: portfolios.length,
      bestPerformer: {
        fundName: bestPerformer.fundName,
        profitLossPercentage: bestPerformer.profitLossPercentage || 0
      },
      worstPerformer: {
        fundName: worstPerformer.fundName,
        profitLossPercentage: worstPerformer.profitLossPercentage || 0
      },
      avgReturn: portfolios.reduce((sum: number, p: any) => sum + (p.profitLossPercentage || 0), 0) / portfolios.length
    }

    return NextResponse.json({
      portfolios,
      summary,
      lastUpdated: new Date().toISOString()
    })

  } catch (error) {
    console.error('Error in live portfolio tracking:', error)
    return NextResponse.json(
      { error: 'Failed to fetch live portfolio data' },
      { status: 500 }
    )
  }
}

// WebSocket-like endpoint for real-time updates
export async function POST(request: NextRequest) {
  try {
    const { userId, action } = await request.json()

    if (action === 'subscribe') {
      // In a real implementation, you would set up WebSocket connections here
      // For now, we'll return the current state
      const response = await GET(request)
      return response
    }

    if (action === 'refresh') {
      // Force refresh all portfolio NAVs
      const portfolioSnapshot = await adminDb
        .collection('portfolios')
        .where('userId', '==', userId)
        .where('status', '==', 'active')
        .get()

      const refreshedCount = portfolioSnapshot.docs.length
      
      // Trigger background refresh
      portfolioSnapshot.docs.forEach(async (doc: any) => {
        const portfolioData = doc.data()
        try {
          const currentFund = await indianMutualFundAPI.getFundBySchemeCode(portfolioData.schemeCode)
          if (currentFund) {
            const currentValue = portfolioData.units * currentFund.nav
            const profitLoss = currentValue - portfolioData.investedAmount
            const profitLossPercentage = (profitLoss / portfolioData.investedAmount) * 100
            
            await adminDb.collection('portfolios').doc(doc.id).update({
              currentValue,
              profitLoss,
              profitLossPercentage,
              latestNAV: currentFund.nav,
              updatedAt: new Date()
            })
          }
        } catch (error) {
          console.error(`Error refreshing portfolio ${doc.id}:`, error)
        }
      })

      return NextResponse.json({
        success: true,
        message: `Refreshing ${refreshedCount} portfolio items`,
        refreshedCount
      })
    }

    return NextResponse.json(
      { error: 'Invalid action' },
      { status: 400 }
    )

  } catch (error) {
    console.error('Error in live tracking POST:', error)
    return NextResponse.json(
      { error: 'Failed to process request' },
      { status: 500 }
    )
  }
}
