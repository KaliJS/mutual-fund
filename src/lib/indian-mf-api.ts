/**
 * Indian Stock Market API - Mutual Fund Service
 * Complete integration with IndianAPI.in for mutual fund data
 * Based on documentation: https://indianapi.in/indian-stock-market
 */

export interface RealTimeFundData {
  schemeCode: string
  schemeName: string
  nav: number
  date: string
  fundHouse: string
  schemeType: string
  category: string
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
  aum?: number
  expenseRatio?: number
  rating?: number
  riskLevel: 'Low' | 'Moderate' | 'High'
}

export interface FundSearchResult {
  id: string
  schemeName: string
  isin: string
  schemeType: string
  categoryId: string
}

class IndianMutualFundAPI {
  private baseURL = 'https://stock.indianapi.in'
  
  private headers = {
    'X-Api-Key': `${process.env.NEXT_PUBLIC_INDIAN_API_KEY}`,
    'Content-Type': 'application/json'
  }

  // Cache for performance
  private cache = new Map<string, { data: any, timestamp: number }>()
  private cacheTimeout = 5 * 60 * 1000 // 5 minutes

  /**
   * Get all mutual funds
   * Uses /mutual_funds endpoint
   */
  async getAllFunds(): Promise<RealTimeFundData[]> {
    try {
      console.log('📊 Fetching all mutual funds from IndianAPI...')
      
      const cached = this.getFromCache('all_funds')
      if (cached) {
        console.log('💾 Returning cached mutual funds data')
        return cached
      }

      const response = await fetch(`${this.baseURL}/mutual_funds`, {
        headers: this.headers
      })

      if (!response.ok) {
        throw new Error(`API error: ${response.status} ${response.statusText}`)
      }

      const data = await response.json()
      console.log('✅ Mutual funds data received from IndianAPI')
      
      const transformedData = this.transformMutualFundsData(data)
      this.setCache('all_funds', transformedData)
      
      return transformedData
    } catch (error) {
      console.error('❌ Error fetching mutual funds:', error)
      throw new Error(`Failed to fetch mutual funds: ${error}`)
    }
  }

  /**
   * Search mutual funds by name
   * Uses /mutual_fund_search endpoint
   */
  async searchFunds(query: string): Promise<FundSearchResult[]> {
    try {
      console.log(`🔍 Searching mutual funds for: "${query}"`)
      
      const cacheKey = `search_${query}`
      const cached = this.getFromCache(cacheKey)
      if (cached) {
        return cached
      }

      const response = await fetch(`${this.baseURL}/mutual_fund_search?query=${encodeURIComponent(query)}`, {
        headers: this.headers
      })

      if (!response.ok) {
        throw new Error(`Search API error: ${response.status}`)
      }

      const data = await response.json()
      console.log(`✅ Found ${data.length} matching funds`)
      
      const results = this.transformSearchResults(data)
      this.setCache(cacheKey, results)
      
      return results
    } catch (error) {
      console.error('❌ Error searching funds:', error)
      return []
    }
  }

  /**
   * Get fund by scheme code
   * Uses search to find specific fund
   */
  async getFundBySchemeCode(schemeCode: string): Promise<RealTimeFundData | null> {
    try {
      console.log(`📈 Fetching fund details for scheme: ${schemeCode}`)
      
      const cached = this.getFromCache(`fund_${schemeCode}`)
      if (cached) {
        return cached
      }

      // First try to get all funds and find the specific one
      const allFunds = await this.getAllFunds()
      const fund = allFunds.find(f => f.schemeCode === schemeCode)
      
      if (fund) {
        this.setCache(`fund_${schemeCode}`, fund)
        return fund
      }

      // If not found in all funds, try search
      const searchResults = await this.searchFunds(schemeCode)
      if (searchResults.length > 0) {
        // Convert search result to fund data (limited info)
        const result = searchResults[0]
        const limitedFund: RealTimeFundData = {
          schemeCode: result.id,
          schemeName: result.schemeName,
          nav: 0, // Will need separate call to get NAV
          date: new Date().toISOString().split('T')[0],
          fundHouse: this.extractFundHouse(result.schemeName),
          schemeType: result.schemeType,
          category: this.categorizeScheme(result.schemeName),
          returns: {
            '1d': 0, '1w': 0, '1m': 0, '3m': 0,
            '6m': 0, '1y': 0, '3y': 0, '5y': 0
          },
          riskLevel: this.determineRiskLevel(result.schemeName)
        }
        
        this.setCache(`fund_${schemeCode}`, limitedFund)
        return limitedFund
      }

      console.log(`❌ Fund not found: ${schemeCode}`)
      return null
    } catch (error) {
      console.error(`❌ Error fetching fund ${schemeCode}:`, error)
      return null
    }
  }

  /**
   * Get historical data for a fund
   * Note: IndianAPI might not have direct historical endpoint,
   * so we'll use current data as baseline
   */
  async getHistoricalData(schemeCode: string, period: string = '1y'): Promise<any[]> {
    try {
      console.log(`📊 Getting historical data for ${schemeCode} (${period})`)
      
      // For now, return current NAV as single point
      // This can be expanded when IndianAPI adds historical endpoints
      const fund = await this.getFundBySchemeCode(schemeCode)
      
      if (!fund) {
        return []
      }

      // Generate synthetic historical data based on returns
      return this.generateHistoricalData(fund, period)
    } catch (error) {
      console.error('❌ Error fetching historical data:', error)
      return []
    }
  }

  /**
   * Transform IndianAPI mutual funds response
   * Handles the nested category structure from /mutual_funds endpoint
   */
  private transformMutualFundsData(data: any): RealTimeFundData[] {
    console.log('🔄 Transforming IndianAPI mutual funds data...')
    
    let allFunds: any[] = []
    
    // Handle nested structure: { "Equity": { "Large Cap": [...] } }
    if (data.Equity) {
      Object.keys(data.Equity).forEach(category => {
        if (Array.isArray(data.Equity[category])) {
          allFunds = allFunds.concat(data.Equity[category].map((fund: any) => ({
            ...fund,
            category: category,
            mainCategory: 'Equity'
          })))
        }
      })
    }
    
    // Handle other categories
    ['Debt', 'Hybrid', 'Solution Oriented', 'Others'].forEach(mainCategory => {
      if (data[mainCategory]) {
        Object.keys(data[mainCategory]).forEach(subCategory => {
          if (Array.isArray(data[mainCategory][subCategory])) {
            allFunds = allFunds.concat(data[mainCategory][subCategory].map((fund: any) => ({
              ...fund,
              category: subCategory,
              mainCategory: mainCategory
            })))
          }
        })
      }
    })
    
    console.log(`📈 Processing ${allFunds.length} mutual funds`)
    
    return allFunds.map((fund: any, index: number) => ({
      schemeCode: fund.scheme_code || fund.fund_code || `IND${index + 100000}`,
      schemeName: fund.fund_name || fund.schemeName || 'Unknown Fund',
      nav: this.parseNumber(fund.latest_nav || fund.nav || fund.current_nav) || 0,
      date: this.formatDate(fund.date || fund.nav_date),
      fundHouse: this.extractFundHouse(fund.fund_name || fund.amc_name || ''),
      schemeType: fund.scheme_type || this.extractSchemeType(fund.fund_name || ''),
      category: fund.category || this.categorizeScheme(fund.fund_name || ''),
      returns: {
        '1d': this.parseNumber(fund.daily_return || fund['1_day_return']) || 0,
        '1w': this.parseNumber(fund.weekly_return || fund['1_week_return']) || 0,
        '1m': this.parseNumber(fund['1_month_return'] || fund.monthly_return) || 0,
        '3m': this.parseNumber(fund['3_month_return'] || fund.quarterly_return) || 0,
        '6m': this.parseNumber(fund['6_month_return'] || fund.half_yearly_return) || 0,
        '1y': this.parseNumber(fund['1_year_return'] || fund.annual_return) || 0,
        '3y': this.parseNumber(fund['3_year_return'] || fund.three_year_return) || 0,
        '5y': this.parseNumber(fund['5_year_return'] || fund.five_year_return) || 0,
      },
      aum: this.parseNumber(fund.asset_size || fund.aum),
      expenseRatio: this.parseNumber(fund.expense_ratio || fund.fees),
      rating: this.parseNumber(fund.star_rating || fund.rating),
      riskLevel: this.determineRiskLevel(fund.fund_name || '')
    }))
  }

  /**
   * Transform search results from /mutual_fund_search
   */
  private transformSearchResults(data: any[]): FundSearchResult[] {
    return (data || []).map((item: any) => ({
      id: item.id || item.scheme_code || '',
      schemeName: item.schemeName || item.scheme_name || '',
      isin: item.isin || '',
      schemeType: item.schemeType || item.scheme_type || '',
      categoryId: item.categoryId || item.category_id || ''
    }))
  }

  /**
   * Generate synthetic historical data from current returns
   */
  private generateHistoricalData(fund: RealTimeFundData, period: string): any[] {
    const now = new Date()
    const data = []
    
    // Determine number of points based on period
    const periodMap: { [key: string]: number } = {
      '1w': 7, '1m': 30, '3m': 90, '6m': 180, '1y': 365, '3y': 1095, '5y': 1825
    }
    
    const days = periodMap[period] || 365
    const returnRate = fund.returns[period as keyof typeof fund.returns] || 0
    
    for (let i = days; i >= 0; i--) {
      const date = new Date(now.getTime() - i * 24 * 60 * 60 * 1000)
      const progress = (days - i) / days
      const nav = fund.nav * (1 + (returnRate / 100) * progress)
      
      data.push({
        date: date.toISOString().split('T')[0],
        nav: Number(nav.toFixed(4))
      })
    }
    
    return data
  }

  // Utility methods
  private getFromCache(key: string): any {
    const cached = this.cache.get(key)
    if (cached && Date.now() - cached.timestamp < this.cacheTimeout) {
      return cached.data
    }
    this.cache.delete(key)
    return null
  }

  private setCache(key: string, data: any): void {
    this.cache.set(key, { data, timestamp: Date.now() })
  }

  private parseNumber(value: any): number | undefined {
    if (value === null || value === undefined || value === '') return undefined
    const num = typeof value === 'number' ? value : parseFloat(String(value))
    return isNaN(num) ? undefined : num
  }

  private formatDate(date: any): string {
    if (!date) return new Date().toISOString().split('T')[0]
    if (date instanceof Date) return date.toISOString().split('T')[0]
    return String(date).split('T')[0]
  }

  private extractFundHouse(schemeName: string): string {
    const name = schemeName.toLowerCase()
    
    const fundHouses = [
      'sbi', 'icici', 'hdfc', 'axis', 'kotak', 'reliance', 'aditya birla',
      'nippon', 'franklin templeton', 'dsp', 'tata', 'mahindra', 'uti',
      'l&t', 'canara robeco', 'invesco', 'mirae asset', 'pgim', 'quant',
      'bajaj finserv', 'baroda bnp paribas', 'edelweiss', 'hsbc', 'idfc',
      'iifl', 'indiabulls', 'jm financial', 'motilal oswal', 'principal',
      'sundaram', 'taurus', 'union', 'yes'
    ]
    
    for (const house of fundHouses) {
      if (name.includes(house)) {
        return house.split(' ').map(word => 
          word.charAt(0).toUpperCase() + word.slice(1)
        ).join(' ')
      }
    }
    
    // Extract first word as fund house
    return schemeName.split(' ')[0] || 'Unknown'
  }

  private extractSchemeType(schemeName: string): string {
    const name = schemeName.toLowerCase()
    
    if (name.includes('equity') || name.includes('stock')) return 'Equity'
    if (name.includes('debt') || name.includes('bond') || name.includes('gilt')) return 'Debt'
    if (name.includes('hybrid') || name.includes('balanced')) return 'Hybrid'
    if (name.includes('index') || name.includes('etf')) return 'Index'
    if (name.includes('elss') || name.includes('tax')) return 'ELSS'
    if (name.includes('liquid') || name.includes('money')) return 'Liquid'
    
    return 'Others'
  }

  private categorizeScheme(schemeName: string): string {
    const name = schemeName.toLowerCase()
    
    // Equity categories
    if (name.includes('large cap') || name.includes('bluechip')) return 'Large Cap'
    if (name.includes('mid cap')) return 'Mid Cap'
    if (name.includes('small cap')) return 'Small Cap'
    if (name.includes('multi cap') || name.includes('flexi cap')) return 'Multi Cap'
    if (name.includes('value')) return 'Value'
    if (name.includes('growth')) return 'Growth'
    if (name.includes('dividend')) return 'Dividend Yield'
    
    // Debt categories
    if (name.includes('gilt') || name.includes('government')) return 'Gilt'
    if (name.includes('corporate') || name.includes('credit')) return 'Corporate Bond'
    if (name.includes('duration') || name.includes('maturity')) return 'Duration'
    if (name.includes('liquid')) return 'Liquid'
    if (name.includes('ultra short')) return 'Ultra Short Duration'
    if (name.includes('short')) return 'Short Duration'
    if (name.includes('medium')) return 'Medium Duration'
    if (name.includes('long')) return 'Long Duration'
    
    // Hybrid categories
    if (name.includes('aggressive')) return 'Aggressive Hybrid'
    if (name.includes('conservative')) return 'Conservative Hybrid'
    if (name.includes('balanced')) return 'Balanced Hybrid'
    
    // Others
    if (name.includes('index')) return 'Index'
    if (name.includes('etf')) return 'ETF'
    if (name.includes('fof') || name.includes('fund of fund')) return 'Fund of Funds'
    if (name.includes('international') || name.includes('global')) return 'International'
    
    return 'Others'
  }

  private determineRiskLevel(schemeName: string): 'Low' | 'Moderate' | 'High' {
    const name = schemeName.toLowerCase()
    
    // High risk
    if (name.includes('small cap') || name.includes('mid cap') || 
        name.includes('sector') || name.includes('thematic') ||
        name.includes('emerging') || name.includes('aggressive')) {
      return 'High'
    }
    
    // Low risk
    if (name.includes('liquid') || name.includes('money market') ||
        name.includes('ultra short') || name.includes('gilt') ||
        name.includes('government') || name.includes('conservative')) {
      return 'Low'
    }
    
    // Moderate risk (default)
    return 'Moderate'
  }
}

// Export singleton instance
export const indianMutualFundAPI = new IndianMutualFundAPI()

// For backward compatibility
export const mutualFundAPI = indianMutualFundAPI
export default indianMutualFundAPI
