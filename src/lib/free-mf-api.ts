/**
 * Free Mutual Fund API using AMFI and mfapi.in
 * - AMFI NAVAll.txt for latest NAVs and scheme metadata
 * - mfapi.in for historical data and per-scheme details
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

class FreeMutualFundAPIService {
  private amfiURL = 'https://www.amfiindia.com/spages/NAVAll.txt'
  private mfapiBase = 'https://api.mfapi.in'

  private cache = new Map<string, { data: any; ts: number }>()
  private cacheTtlMs = 5 * 60 * 1000

  async getAllFunds(): Promise<RealTimeFundData[]> {
    const cacheKey = 'all_funds'
    const cached = this.getFromCache<RealTimeFundData[]>(cacheKey)
    if (cached) return cached

    const text = await this.fetchAMFIText()
    const funds = this.parseAMFI(text)

    this.setCache(cacheKey, funds)
    return funds
  }

  async getFundBySchemeCode(schemeCode: string): Promise<RealTimeFundData | null> {
    const all = await this.getAllFunds()
    return all.find(f => f.schemeCode === schemeCode) || null
  }

  async getHistoricalData(schemeCode: string): Promise<{ date: string; nav: number }[]> {
    const res = await fetch(`${this.mfapiBase}/mf/${encodeURIComponent(schemeCode)}`)
    if (!res.ok) return []
    const data = await res.json()
    const history = Array.isArray(data?.data) ? data.data : []
    return history.map((row: any) => ({
      date: String(row.date),
      nav: Number(row.nav)
    }))
  }

  async searchFunds(query: string): Promise<RealTimeFundData[]> {
    const q = query.trim().toLowerCase()
    if (!q) return []
    const all = await this.getAllFunds()
    return all.filter(f =>
      f.schemeName.toLowerCase().includes(q) ||
      f.fundHouse.toLowerCase().includes(q) ||
      f.category.toLowerCase().includes(q)
    ).slice(0, 50)
  }

  private async fetchAMFIText(): Promise<string> {
    const res = await fetch(this.amfiURL, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; MFApp/1.0)'
      }
    })
    if (!res.ok) throw new Error(`AMFI fetch failed: ${res.status}`)
    return await res.text()
  }

  private parseAMFI(text: string): RealTimeFundData[] {
    const lines = text.split(/\r?\n/)
    const result: RealTimeFundData[] = []

    for (const line of lines) {
      const cols = line.split(';')
      if (cols.length < 6) continue

      const [schemeCode, , , schemeName, navStr, dateStr] = cols
      if (!/^[0-9]+$/.test(schemeCode.trim())) continue

      const nav = Number(navStr)
      const date = dateStr?.trim()
      const scheme = schemeName?.trim()
      if (!scheme || !date || Number.isNaN(nav)) continue

      const fundHouse = this.extractFundHouse(scheme)
      const schemeType = this.extractSchemeType(scheme)
      const category = this.categorizeScheme(scheme)

      result.push({
        schemeCode: schemeCode.trim(),
        schemeName: scheme,
        nav,
        date,
        fundHouse,
        schemeType,
        category,
        returns: { '1d': 0, '1w': 0, '1m': 0, '3m': 0, '6m': 0, '1y': 0, '3y': 0, '5y': 0 },
        riskLevel: this.determineRiskLevel(scheme)
      })
    }

    return result
  }

  private extractFundHouse(schemeName: string): string {
    const prefix = schemeName.split(' ')[0]
    return prefix || 'Unknown'
  }

  private extractSchemeType(schemeName: string): string {
    const name = schemeName.toLowerCase()
    if (name.includes('equity') || name.includes('stock')) return 'Equity'
    if (name.includes('debt') || name.includes('bond') || name.includes('gilt')) return 'Debt'
    if (name.includes('hybrid') || name.includes('balanced')) return 'Hybrid'
    if (name.includes('index') || name.includes('etf')) return 'Index'
    if (name.includes('liquid') || name.includes('money')) return 'Liquid'
    return 'Others'
  }

  private categorizeScheme(schemeName: string): string {
    const name = schemeName.toLowerCase()
    if (name.includes('large cap') || name.includes('bluechip')) return 'Large Cap'
    if (name.includes('mid cap')) return 'Mid Cap'
    if (name.includes('small cap')) return 'Small Cap'
    if (name.includes('multi cap') || name.includes('flexi cap')) return 'Multi Cap'
    if (name.includes('value')) return 'Value'
    if (name.includes('growth')) return 'Growth'
    if (name.includes('dividend')) return 'Dividend Yield'
    if (name.includes('gilt') || name.includes('government')) return 'Gilt'
    if (name.includes('corporate') || name.includes('credit')) return 'Corporate Bond'
    if (name.includes('duration') || name.includes('maturity')) return 'Duration'
    if (name.includes('liquid')) return 'Liquid'
    return 'Others'
  }

  private determineRiskLevel(schemeName: string): 'Low' | 'Moderate' | 'High' {
    const name = schemeName.toLowerCase()
    if (name.includes('small cap') || name.includes('mid cap') || name.includes('sector') || name.includes('thematic')) return 'High'
    if (name.includes('liquid') || name.includes('money') || name.includes('gilt') || name.includes('government')) return 'Low'
    return 'Moderate'
  }

  private getFromCache<T>(key: string): T | null {
    const entry = this.cache.get(key)
    if (!entry) return null
    if (Date.now() - entry.ts > this.cacheTtlMs) {
      this.cache.delete(key)
      return null
    }
    return entry.data as T
  }

  private setCache(key: string, data: any) {
    this.cache.set(key, { data, ts: Date.now() })
  }
}

export const freeMutualFundAPI = new FreeMutualFundAPIService()
export default freeMutualFundAPI


