export interface MutualFund {
  id: string
  schemeName: string
  schemeCode: string
  nav: number
  date: string
  fundHouse: string
  schemeType: string
  category: string
  subCategory?: string
  riskLevel: 'Low' | 'Moderate' | 'High'
  rating?: number
  aum?: number
  expenseRatio?: number
  minSipAmount?: number
  minLumpsumAmount?: number
  exitLoad?: string
  lockInPeriod?: string
  returns: {
    '1d': number
    '1w': number
    '1m': number
    '3m': number
    '6m': number
    '1y': number
    '3y': number
    '5y': number
  }
}

export interface Portfolio {
  id: string
  userId: string
  fundId: string
  fundName: string
  schemeCode: string
  investmentType: 'SIP' | 'Lumpsum'
  investedAmount: number
  currentValue: number
  units: number
  averageNav: number
  investmentDate: Date
  profitLoss: number
  profitLossPercentage: number
  status: 'active' | 'redeemed'
  createdAt: Date
  updatedAt: Date
}

export interface Wishlist {
  id: string
  userId: string
  fundId: string
  fundName: string
  schemeCode: string
  addedAt: Date
}

export interface User {
  uid: string
  email: string
  displayName: string
  photoURL?: string
  role: 'user' | 'admin'
  createdAt: Date
  lastLoginAt: Date
  isEmailVerified: boolean
  phoneNumber?: string
  isPhoneVerified?: boolean
  preferences?: {
    currency: string
    notifications: boolean
    theme: 'light' | 'dark'
  }
}

export interface Transaction {
  id: string
  userId: string
  portfolioId: string
  type: 'buy' | 'sell' | 'sip'
  amount: number
  units: number
  nav: number
  date: Date
  status: 'completed' | 'pending' | 'failed'
  paymentMethod?: string
  transactionId?: string
}

export interface SIPPlan {
  id: string
  userId: string
  fundId: string
  amount: number
  frequency: 'monthly' | 'quarterly' | 'weekly'
  startDate: Date
  endDate?: Date
  status: 'active' | 'paused' | 'completed'
  autoDebit: boolean
  createdAt: Date
}

export interface MarketData {
  sensex: number
  nifty: number
  sensexChange: number
  niftyChange: number
  sensexChangePercent: number
  niftyChangePercent: number
  lastUpdated: Date
}

export interface AdminStats {
  totalUsers: number
  totalPortfolios: number
  totalInvestments: number
  activeUsers: number
  newUsersToday: number
  topFunds: {
    fundName: string
    investors: number
    totalInvestment: number
  }[]
}
