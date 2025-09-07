import { NextResponse } from 'next/server'

const TD_BASE = 'https://api.twelvedata.com'

async function fetchTDQuotes(symbols: string[], apikey: string) {
  const url = `${TD_BASE}/quote?symbol=${encodeURIComponent(symbols.join(','))}&apikey=${encodeURIComponent(apikey)}`
  const res = await fetch(url)
  if (!res.ok) throw new Error(`TwelveData error: ${res.status}`)
  const data = await res.json()
  if (data?.code || data?.status === 'error') throw new Error(data?.message || 'TwelveData error')
  // Twelve Data returns { data: [...] } for multiple, or single object for one
  const items = Array.isArray(data?.data) ? data.data : Array.isArray(data) ? data : [data]
  return items
}

export async function GET() {
  try {
    const apikey = process.env.NEXT_PUBLIC_TWELVE_DATA_API_KEY
    if (!apikey) {
      return NextResponse.json({ error: 'Missing Twelve Data API key (set TWELVE_DATA_API_KEY)' }, { status: 500 })
    }

    // Curate a small NSE list for movers (common liquid names)
    const symbols = [
      'RELIANCE:NSE', 'TCS:NSE', 'INFY:NSE', 'HDFCBANK:NSE', 'ICICIBANK:NSE', 'SBIN:NSE',
      'HINDUNILVR:NSE', 'ITC:NSE', 'LT:NSE', 'BHARTIARTL:NSE', 'ASIANPAINT:NSE', 'KOTAKBANK:NSE'
    ]

    const quotes = await fetchTDQuotes(symbols, apikey)
    const mapped = quotes
      .map((q: any) => ({
        ticker: q?.symbol,
        company: q?.name || q?.symbol,
        price: Number(q?.price),
        percent_change: Number(q?.percent_change),
        net_change: Number(q?.change),
        volume: Number(q?.volume || 0)
      }))
      .filter((x: any) => Number.isFinite(x.price))

    // Derive top gainers/losers from percent_change
    const top_gainers = [...mapped].sort((a, b) => b.percent_change - a.percent_change).slice(0, 10)
    const top_losers = [...mapped].sort((a, b) => a.percent_change - b.percent_change).slice(0, 10)

    return NextResponse.json({
      trending_stocks: { top_gainers, top_losers },
      timestamp: new Date().toISOString(),
      source: 'twelvedata'
    })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}


