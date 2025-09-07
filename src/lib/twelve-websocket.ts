'use client'

export interface MarketIndex {
  name: string
  symbol: string
  value: number
  change: number
  changePercentage: number
  lastUpdated: Date
}

export interface MarketDataUpdate {
  indices: MarketIndex[]
  chartData: { time: string; nifty: number; sensex: number }[]
  timestamp: Date
}

type Listener = (data: MarketDataUpdate) => void

class TwelveMarketService {
  private listeners: Listener[] = []
  private ws: WebSocket | null = null
  private isWsConnected = false
  private pollTimer: NodeJS.Timeout | null = null
  private lastData: Record<string, any> = {}
  private reconnectAttempts = 0
  private readonly MAX_RECONNECTS = 3
  private readonly POLL_MS = 30000
  private readonly symbols = ['NSEI', 'BSESN']

  start(): void {
    this.stop()
    this.connectWebSocket()
    // Always keep REST polling as a safety net
    this.pollTimer = setInterval(() => this.fetchQuotesREST(), this.POLL_MS)
    this.fetchQuotesREST()
  }

  stop(): void {
    if (this.ws) {
      try { this.ws.close() } catch {}
      this.ws = null
    }
    if (this.pollTimer) {
      clearInterval(this.pollTimer)
      this.pollTimer = null
    }
    this.isWsConnected = false
    this.reconnectAttempts = 0
  }

  addListener(cb: Listener): void {
    this.listeners.push(cb)
  }

  removeListener(cb: Listener): void {
    this.listeners = this.listeners.filter(l => l !== cb)
  }

  getConnectionStatus(): { isConnected: boolean; reconnectAttempts: number } {
    return { isConnected: this.isWsConnected, reconnectAttempts: this.reconnectAttempts }
  }

  async refresh(): Promise<void> {
    await this.fetchQuotesREST()
  }

  private connectWebSocket(): void {
    const apikey = process.env.NEXT_PUBLIC_TWELVE_DATA_API_KEY || ''
    if (!apikey) return

    // Twelve Data WS endpoint (price stream). If this fails, REST polling remains.
    const url = `wss://ws.twelvedata.com/v1/quotes/price?apikey=${encodeURIComponent(apikey)}`
    try {
      this.ws = new WebSocket(url)
    } catch {
      this.ws = null
      return
    }

    this.ws.onopen = () => {
      this.isWsConnected = true
      this.reconnectAttempts = 0
      // Try sending a subscribe payload. Ignore if provider differs; REST will still update UI.
      try {
        const payload = { action: 'subscribe', params: { symbols: this.symbols.join(',') } }
        this.ws?.send(JSON.stringify(payload))
      } catch {}
    }

    this.ws.onmessage = (evt) => {
      try {
        const msg = JSON.parse(evt.data as string)
        // Accept generic formats {symbol, price} or nested
        const symbol = msg.symbol || msg.SYMBOL || msg.data?.symbol
        const price = Number(msg.price ?? msg.PRICE ?? msg.data?.price)
        if (symbol && Number.isFinite(price)) {
          const ts = new Date()
          this.lastData[symbol] = { price, ts }
          this.emitUpdate()
        }
      } catch {}
    }

    this.ws.onerror = () => {
      this.isWsConnected = false
    }

    this.ws.onclose = () => {
      this.isWsConnected = false
      if (this.reconnectAttempts < this.MAX_RECONNECTS) {
        this.reconnectAttempts += 1
        setTimeout(() => this.connectWebSocket(), 1000 * this.reconnectAttempts)
      }
    }
  }

  private async fetchQuotesREST(): Promise<void> {
    const apikey = process.env.NEXT_PUBLIC_TWELVE_DATA_API_KEY || ''
    if (!apikey) return
    try {
      const url = `https://api.twelvedata.com/quote?symbol=${encodeURIComponent(this.symbols.join(','))}&apikey=${encodeURIComponent(apikey)}`
      const res = await fetch(url)
      if (!res.ok) return
      const data = await res.json()
      const items = Array.isArray(data?.data) ? data.data : Array.isArray(data) ? data : [data]
      const now = new Date()
      items.forEach((q: any) => {
        const sym = q?.symbol
        const price = Number(q?.price)
        if (sym && Number.isFinite(price)) {
          this.lastData[sym] = { price, ts: now, prev: Number(q?.previous_close), change: Number(q?.change), percent_change: Number(q?.percent_change) }
        }
      })
      this.emitUpdate()
    } catch {}
  }

  private emitUpdate(): void {
    const now = new Date()
    const mapIndex = (label: string, symbol: string): MarketIndex => {
      const q = this.lastData[symbol] || {}
      const value = Number(q.price) || 0
      const prev = Number(q.prev)
      const change = Number.isFinite(prev) && prev !== 0 ? value - prev : Number(q.change || 0)
      const changePct = Number.isFinite(prev) && prev !== 0 ? (change / prev) * 100 : Number(q.percent_change || 0)
      return {
        name: label,
        symbol,
        value,
        change,
        changePercentage: changePct,
        lastUpdated: q.ts || now
      }
    }

    const indices: MarketIndex[] = [
      mapIndex('NIFTY 50', 'NSEI'),
      mapIndex('SENSEX', 'BSESN')
    ]

    const chartData = this.generateChart(indices)
    const update: MarketDataUpdate = { indices, chartData, timestamp: now }
    this.listeners.forEach(l => {
      try { l(update) } catch {}
    })
  }

  private generateChart(indices: MarketIndex[]): { time: string; nifty: number; sensex: number }[] {
    const now = new Date()
    const nifty = indices.find(i => i.symbol === 'NSEI')?.value || 18500
    const sensex = indices.find(i => i.symbol === 'BSESN')?.value || 62000
    const points: { time: string; nifty: number; sensex: number }[] = []
    for (let i = 6; i >= 0; i--) {
      const t = new Date(now.getTime() - i * 30 * 60 * 1000)
      const label = t.toLocaleTimeString('en-IN', { hour12: false, hour: '2-digit', minute: '2-digit' })
      const variation = (Math.random() - 0.5) * 0.4
      points.push({ time: label, nifty: nifty * (1 + variation / 100), sensex: sensex * (1 + variation / 100) })
    }
    return points
  }
}

export const twelveMarketService = new TwelveMarketService()
export default twelveMarketService


