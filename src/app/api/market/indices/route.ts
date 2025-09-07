import { NextResponse } from 'next/server'

const TD_BASE = 'https://api.twelvedata.com'

async function fetchTDQuote(symbol: string, apikey: string) {
  const url = `${TD_BASE}/quote?symbol=${encodeURIComponent(symbol)}&apikey=${encodeURIComponent(apikey)}`
  const res = await fetch(url)
  if (!res.ok) throw new Error(`TwelveData error: ${res.status}`)
  const data = await res.json()
  if (data?.code || data?.status === 'error') throw new Error(data?.message || 'TwelveData error')
  return data
}

async function trySymbols(symbols: string[], apikey: string) {
  for (const s of symbols) {
    try {
      const q = await fetchTDQuote(s, apikey)
      return { symbol: s, quote: q }
    } catch {}
  }
  throw new Error('No valid symbols resolved for indices')
}

export async function GET() {
  try {
    const apikey = process.env.TWELVE_DATA_API_KEY || process.env.NEXT_PUBLIC_TWELVE_DATA_API_KEY
    if (!apikey) {
      return NextResponse.json({ error: 'Missing Twelve Data API key (set TWELVE_DATA_API_KEY)' }, { status: 500 })
    }

    // Candidate symbols for indices (Twelve Data symbol formats)
    const niftyCandidates = ['NSEI', 'NSE:NIFTY', 'NIFTY']
    const sensexCandidates = ['BSESN', 'BSE:SENSEX', 'SENSEX']

    const [nifty, sensex] = await Promise.all([
      trySymbols(niftyCandidates, apikey),
      trySymbols(sensexCandidates, apikey)
    ])

    const mapQuote = (label: string, resolved: { symbol: string; quote: any }) => {
      const q = resolved.quote
      const price = Number(q?.price)
      const prev = Number(q?.previous_close)
      const change = isFinite(price) && isFinite(prev) ? price - prev : Number(q?.change || 0)
      const changePct = isFinite(price) && isFinite(prev) && prev !== 0 ? (change / prev) * 100 : Number(q?.percent_change || 0)
      return {
        name: label,
        symbol: resolved.symbol,
        value: price,
        change,
        changePercentage: changePct,
        lastUpdated: new Date().toISOString()
      }
    }

    const indices = [
      mapQuote('NIFTY 50', nifty),
      mapQuote('SENSEX', sensex)
    ]

    return NextResponse.json({ indices, timestamp: new Date().toISOString(), source: 'twelvedata' })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}


