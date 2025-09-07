import { NextRequest, NextResponse } from 'next/server'
import { adminDb } from '@/lib/firebase-admin'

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

    // Get user's portfolio from Firestore
    const portfolioSnapshot = await adminDb
      .collection('portfolios')
      .where('userId', '==', userId)
      .where('status', '==', 'active')
      .get()

    const portfolios = portfolioSnapshot.docs.map((doc: any) => {
      const data = doc.data()
      return {
        ...data,
        investmentDate: data.investmentDate?.toDate(),
        createdAt: data.createdAt?.toDate(),
        updatedAt: data.updatedAt?.toDate()
      }
    })

    // Calculate portfolio summary
    const totalInvestment = portfolios.reduce((sum: number, p: any) => sum + (p.investedAmount || 0), 0)
    const totalCurrentValue = portfolios.reduce((sum: number, p: any) => sum + (p.currentValue || 0), 0)
    const totalProfitLoss = totalCurrentValue - totalInvestment
    const totalProfitLossPercentage = totalInvestment > 0 ? (totalProfitLoss / totalInvestment) * 100 : 0

    const summary = {
      totalInvestment,
      totalCurrentValue,
      totalProfitLoss,
      totalProfitLossPercentage,
      totalFunds: portfolios.length
    }

    return NextResponse.json({
      portfolios,
      summary
    })

  } catch (error) {
    console.error('Error fetching portfolio:', error)
    return NextResponse.json(
      { error: 'Failed to fetch portfolio' },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const {
      userId,
      fundId,
      fundName,
      schemeCode,
      investmentType,
      amount,
      nav,
      investmentDate
    } = body

    if (!userId || !fundId || !amount || !nav) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      )
    }

    const units = amount / nav
    const portfolioData = {
      id: '',
      userId,
      fundId,
      fundName,
      schemeCode,
      investmentType: investmentType || 'Lumpsum',
      investedAmount: amount,
      currentValue: amount, // Initially same as invested amount
      units,
      averageNav: nav,
      investmentDate: new Date(investmentDate || Date.now()),
      profitLoss: 0,
      profitLossPercentage: 0,
      status: 'active',
      createdAt: new Date(),
      updatedAt: new Date()
    }

    // Add to Firestore
    const portfolioRef = adminDb.collection('portfolios').doc()
    portfolioData.id = portfolioRef.id
    await portfolioRef.set(portfolioData)

    return NextResponse.json({
      success: true,
      portfolio: portfolioData,
      message: 'Investment added to portfolio successfully'
    })

  } catch (error) {
    console.error('Error adding to portfolio:', error)
    return NextResponse.json(
      { error: 'Failed to add investment to portfolio' },
      { status: 500 }
    )
  }
}

export async function PUT(request: NextRequest) {
  try {
    const body = await request.json()
    const { portfolioId, updates } = body

    if (!portfolioId) {
      return NextResponse.json(
        { error: 'Portfolio ID is required' },
        { status: 400 }
      )
    }

    const portfolioRef = adminDb.collection('portfolios').doc(portfolioId)
    await portfolioRef.update({
      ...updates,
      updatedAt: new Date()
    })

    return NextResponse.json({
      success: true,
      message: 'Portfolio updated successfully'
    })

  } catch (error) {
    console.error('Error updating portfolio:', error)
    return NextResponse.json(
      { error: 'Failed to update portfolio' },
      { status: 500 }
    )
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const portfolioId = searchParams.get('portfolioId')

    if (!portfolioId) {
      return NextResponse.json(
        { error: 'Portfolio ID is required' },
        { status: 400 }
      )
    }

    // Soft delete by updating status
    await adminDb.collection('portfolios').doc(portfolioId).update({
      status: 'redeemed',
      updatedAt: new Date()
    })

    return NextResponse.json({
      success: true,
      message: 'Investment removed from portfolio'
    })

  } catch (error) {
    console.error('Error removing from portfolio:', error)
    return NextResponse.json(
      { error: 'Failed to remove investment from portfolio' },
      { status: 500 }
    )
  }
}
