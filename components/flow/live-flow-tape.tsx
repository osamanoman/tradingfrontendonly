"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { TrendingUp, TrendingDown, Play, Pause, RefreshCw, Filter } from "lucide-react"
import { useState, useEffect, useRef } from "react"
import { useFilters } from "@/components/filters/page-filters"

// Trade types and their characteristics
const tradeTypes = [
  { type: "Sweep", color: "destructive", description: "Multi-exchange aggressive order" },
  { type: "Block", color: "secondary", description: "Large single transaction" },
  { type: "Split", color: "outline", description: "Large order split across time" },
  { type: "Floor", color: "default", description: "Exchange floor transaction" },
]

const exchanges = ["CBOE", "ISE", "AMEX", "PHLX", "NASDAQ", "MIAX", "GEMX", "EDGX"]

const tickers = ["SPX", "NDX", "RUT", "SPY", "QQQ", "IWM", "AAPL", "MSFT", "AMZN", "GOOGL", "TSLA", "NVDA", "META"]

// Generate realistic live trade data
const generateLiveTrade = (id: number) => {
  const ticker = tickers[Math.floor(Math.random() * tickers.length)]
  const isCall = Math.random() > 0.45 // Slight call bias
  const now = new Date()

  // Generate realistic strike prices based on ticker
  let basePrice = 4967 // SPX base
  if (ticker === "NDX") basePrice = 18456
  else if (ticker === "RUT") basePrice = 2089
  else if (ticker === "SPY") basePrice = 496
  else if (ticker === "QQQ") basePrice = 456
  else if (ticker === "IWM") basePrice = 208
  else if (ticker === "AAPL") basePrice = 185
  else if (ticker === "MSFT") basePrice = 415
  else if (ticker === "AMZN") basePrice = 145
  else if (ticker === "GOOGL") basePrice = 165
  else if (ticker === "TSLA") basePrice = 245
  else if (ticker === "NVDA") basePrice = 875
  else if (ticker === "META") basePrice = 485

  // Strike selection (mostly near ATM)
  const strikeDistance = (Math.random() - 0.5) * 0.2 // ±10% from spot
  const strikeIncrement = ticker.includes("X") ? 25 : ticker === "SPY" ? 1 : 5
  const strike = Math.round((basePrice * (1 + strikeDistance)) / strikeIncrement) * strikeIncrement

  // Expiry dates
  const expiryDates = ["06/28", "07/05", "07/19", "08/16", "09/20", "12/20"]
  const expiry = expiryDates[Math.floor(Math.random() * expiryDates.length)]

  // Trade size (realistic distribution)
  const sizeRandom = Math.random()
  let size
  if (sizeRandom < 0.6)
    size = Math.floor(Math.random() * 500) + 50 // Small trades: 50-550
  else if (sizeRandom < 0.85)
    size = Math.floor(Math.random() * 2000) + 500 // Medium trades: 500-2500
  else if (sizeRandom < 0.95)
    size = Math.floor(Math.random() * 5000) + 2000 // Large trades: 2000-7000
  else size = Math.floor(Math.random() * 15000) + 5000 // Huge trades: 5000-20000

  // Option price (realistic based on moneyness and type)
  const moneyness = Math.abs(strike - basePrice) / basePrice
  const timeValue = Math.random() * 10 + 2 // Base time value
  const intrinsicValue = isCall ? Math.max(0, basePrice - strike) : Math.max(0, strike - basePrice)
  const price = intrinsicValue + timeValue * Math.exp(-moneyness * 8) + Math.random() * 5

  // Trade type based on size and characteristics
  let tradeType
  if (size > 5000) tradeType = "Block"
  else if (size > 2000 && Math.random() > 0.5) tradeType = "Sweep"
  else if (size > 1000 && Math.random() > 0.7) tradeType = "Split"
  else tradeType = Math.random() > 0.8 ? "Sweep" : "Floor"

  // Premium calculation
  const premium = size * price * 100 // Options are $100 multiplier

  // Exchange
  const exchange = exchanges[Math.floor(Math.random() * exchanges.length)]

  // Bid/Ask spread simulation
  const spread = price * (0.01 + Math.random() * 0.05) // 1-6% spread
  const bid = price - spread / 2
  const ask = price + spread / 2

  // Trade direction (buy/sell)
  const isBuy = Math.random() > 0.5

  return {
    id,
    time: now.toLocaleTimeString("en-US", { hour12: false }),
    timestamp: now.getTime(),
    ticker,
    type: isCall ? "Call" : "Put",
    strike,
    expiry,
    size,
    price: price,
    bid: bid,
    ask: ask,
    premium,
    tradeType,
    exchange,
    direction: isBuy ? "Buy" : "Sell",
    iv: 0.15 + Math.random() * 0.4, // 15-55% IV
    delta: isCall ? 0.2 + Math.random() * 0.6 : -(0.2 + Math.random() * 0.6),
    volume: Math.floor(Math.random() * 10000) + size, // Daily volume
    openInterest: Math.floor(Math.random() * 50000) + 1000,
  }
}

export function LiveFlowTape() {
  const { selectedTickers, selectedExpiry, contractType } = useFilters()
  const [trades, setTrades] = useState<any[]>([])
  const [isLive, setIsLive] = useState(true)
  const [filter, setFilter] = useState({
    minSize: 0,
    minPremium: 0,
    tradeTypes: ["Sweep", "Block", "Split", "Floor"],
    showOnlyUnusual: false,
  })
  const [sortBy, setSortBy] = useState<"time" | "size" | "premium">("time")
  const intervalRef = useRef<NodeJS.Timeout>()
  const tradeIdRef = useRef(1)

  // Generate initial trades
  useEffect(() => {
    const initialTrades = Array.from({ length: 20 }, (_, i) => generateLiveTrade(tradeIdRef.current++)).sort(
      (a, b) => b.timestamp - a.timestamp,
    )
    setTrades(initialTrades)
  }, [])

  // Live trade generation
  useEffect(() => {
    if (isLive) {
      intervalRef.current = setInterval(
        () => {
          const newTrade = generateLiveTrade(tradeIdRef.current++)
          setTrades((prev) => [newTrade, ...prev.slice(0, 99)]) // Keep last 100 trades
        },
        1000 + Math.random() * 3000,
      ) // 1-4 second intervals
    } else {
      if (intervalRef.current) {
        clearInterval(intervalRef.current)
      }
    }

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current)
      }
    }
  }, [isLive])

  // Filter and sort trades
  const filteredTrades = trades
    .filter((trade) => {
      // Apply filters
      if (selectedTickers.length > 0 && !selectedTickers.includes(trade.ticker)) return false
      if (contractType === "calls" && trade.type !== "Call") return false
      if (contractType === "puts" && trade.type !== "Put") return false
      if (trade.size < filter.minSize) return false
      if (trade.premium < filter.minPremium) return false
      if (!filter.tradeTypes.includes(trade.tradeType)) return false
      if (filter.showOnlyUnusual && trade.size < 1000 && trade.premium < 50000) return false

      return true
    })
    .sort((a, b) => {
      switch (sortBy) {
        case "size":
          return b.size - a.size
        case "premium":
          return b.premium - a.premium
        default:
          return b.timestamp - a.timestamp
      }
    })

  const totalPremium = filteredTrades.reduce((sum, trade) => sum + trade.premium, 0)
  const avgTradeSize =
    filteredTrades.length > 0 ? filteredTrades.reduce((sum, trade) => sum + trade.size, 0) / filteredTrades.length : 0
  const callTrades = filteredTrades.filter((t) => t.type === "Call").length
  const putTrades = filteredTrades.filter((t) => t.type === "Put").length
  const sweepCount = filteredTrades.filter((t) => t.tradeType === "Sweep").length
  const blockCount = filteredTrades.filter((t) => t.tradeType === "Block").length

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <span>Live Flow Tape</span>
          <div className="flex items-center space-x-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsLive(!isLive)}
              className={isLive ? "text-green-600" : "text-red-600"}
            >
              {isLive ? <Pause className="h-4 w-4 mr-1" /> : <Play className="h-4 w-4 mr-1" />}
              {isLive ? "Live" : "Paused"}
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                const newTrades = Array.from({ length: 5 }, () => generateLiveTrade(tradeIdRef.current++))
                setTrades((prev) => [...newTrades, ...prev.slice(0, 95)])
              }}
            >
              <RefreshCw className="h-4 w-4 mr-1" />
              Refresh
            </Button>
          </div>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {/* Current Filter Display */}
          <div className="text-sm text-muted-foreground">
            Showing: {selectedTickers.length > 0 ? selectedTickers.join(", ") : "All tickers"} •
            {selectedExpiry === "all" ? "All Expiries" : selectedExpiry} • {contractType}
          </div>

          {/* Summary Stats */}
          <div className="grid grid-cols-2 md:grid-cols-6 gap-4 p-4 bg-muted/30 rounded-lg">
            <div className="text-center">
              <div className="text-lg font-bold text-white">{filteredTrades.length}</div>
              <div className="text-xs text-gray-300">Total Trades</div>
            </div>
            <div className="text-center">
              <div className="text-lg font-bold text-green-600">${(totalPremium / 1000000).toFixed(1)}M</div>
              <div className="text-xs text-gray-300">Premium Flow</div>
            </div>
            <div className="text-center">
              <div className="text-lg font-bold text-blue-600">{Math.floor(avgTradeSize).toLocaleString()}</div>
              <div className="text-xs text-gray-300">Avg Size</div>
            </div>
            <div className="text-center">
              <div className="text-lg font-bold text-purple-600">
                {callTrades}/{putTrades}
              </div>
              <div className="text-xs text-gray-300">Calls/Puts</div>
            </div>
            <div className="text-center">
              <div className="text-lg font-bold text-yellow-600">{sweepCount}</div>
              <div className="text-xs text-gray-300">Sweeps</div>
            </div>
            <div className="text-center">
              <div className="text-lg font-bold text-orange-600">{blockCount}</div>
              <div className="text-xs text-gray-300">Blocks</div>
            </div>
          </div>

          {/* Filter Controls */}
          <div className="flex flex-wrap items-center gap-2 p-3 bg-muted/20 rounded-lg">
            <div className="flex items-center space-x-2">
              <label className="text-sm text-gray-300">Min Size:</label>
              <select
                value={filter.minSize}
                onChange={(e) => setFilter((prev) => ({ ...prev, minSize: Number(e.target.value) }))}
                className="bg-background border border-gray-600 rounded px-2 py-1 text-sm text-white"
              >
                <option value={0}>All</option>
                <option value={500}>500+</option>
                <option value={1000}>1,000+</option>
                <option value={2500}>2,500+</option>
                <option value={5000}>5,000+</option>
              </select>
            </div>

            <div className="flex items-center space-x-2">
              <label className="text-sm text-gray-300">Min Premium:</label>
              <select
                value={filter.minPremium}
                onChange={(e) => setFilter((prev) => ({ ...prev, minPremium: Number(e.target.value) }))}
                className="bg-background border border-gray-600 rounded px-2 py-1 text-sm text-white"
              >
                <option value={0}>All</option>
                <option value={25000}>$25K+</option>
                <option value={50000}>$50K+</option>
                <option value={100000}>$100K+</option>
                <option value={250000}>$250K+</option>
              </select>
            </div>

            <div className="flex items-center space-x-2">
              <label className="text-sm text-gray-300">Sort by:</label>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as any)}
                className="bg-background border border-gray-600 rounded px-2 py-1 text-sm text-white"
              >
                <option value="time">Time</option>
                <option value="size">Size</option>
                <option value="premium">Premium</option>
              </select>
            </div>

            <Button
              variant={filter.showOnlyUnusual ? "default" : "outline"}
              size="sm"
              onClick={() => setFilter((prev) => ({ ...prev, showOnlyUnusual: !prev.showOnlyUnusual }))}
            >
              <Filter className="h-3 w-3 mr-1" />
              Unusual Only
            </Button>
          </div>

          {/* Trade Table */}
          <div className="overflow-x-auto max-h-[600px] overflow-y-auto">
            <table className="w-full">
              <thead className="sticky top-0 bg-background border-b border-gray-600">
                <tr>
                  <th className="text-left p-2 text-gray-300 text-xs">Time</th>
                  <th className="text-left p-2 text-gray-300 text-xs">Ticker</th>
                  <th className="text-left p-2 text-gray-300 text-xs">Type</th>
                  <th className="text-right p-2 text-gray-300 text-xs">Strike</th>
                  <th className="text-left p-2 text-gray-300 text-xs">Exp</th>
                  <th className="text-right p-2 text-gray-300 text-xs">Size</th>
                  <th className="text-right p-2 text-gray-300 text-xs">Price</th>
                  <th className="text-right p-2 text-gray-300 text-xs">Premium</th>
                  <th className="text-left p-2 text-gray-300 text-xs">Trade</th>
                  <th className="text-left p-2 text-gray-300 text-xs">Exch</th>
                  <th className="text-right p-2 text-gray-300 text-xs">IV</th>
                </tr>
              </thead>
              <tbody>
                {filteredTrades.map((trade, index) => {
                  const isUnusual = trade.size > 2000 || trade.premium > 100000
                  const isRecent = Date.now() - trade.timestamp < 10000 // Last 10 seconds

                  return (
                    <tr
                      key={trade.id}
                      className={`border-b border-gray-700 hover:bg-muted/50 transition-colors ${
                        isRecent ? "bg-green-500/10" : ""
                      } ${isUnusual ? "bg-yellow-500/5" : ""}`}
                    >
                      <td className="p-2 font-mono text-xs text-white">{trade.time}</td>
                      <td className="p-2 font-medium text-xs text-white">{trade.ticker}</td>
                      <td className="p-2">
                        <div className="flex items-center">
                          {trade.type === "Call" ? (
                            <TrendingUp className="h-3 w-3 text-green-600 mr-1" />
                          ) : (
                            <TrendingDown className="h-3 w-3 text-red-600 mr-1" />
                          )}
                          <span className={`text-xs ${trade.type === "Call" ? "text-green-600" : "text-red-600"}`}>
                            {trade.type}
                          </span>
                        </div>
                      </td>
                      <td className="p-2 text-right text-xs text-white">{trade.strike}</td>
                      <td className="p-2 text-xs text-white">{trade.expiry}</td>
                      <td className="p-2 text-right font-medium text-xs text-white">{trade.size.toLocaleString()}</td>
                      <td className="p-2 text-right text-xs text-white">${trade.price.toFixed(2)}</td>
                      <td className="p-2 text-right text-xs text-white">${trade.premium.toLocaleString()}</td>
                      <td className="p-2">
                        <Badge
                          variant={
                            trade.tradeType === "Sweep"
                              ? "destructive"
                              : trade.tradeType === "Block"
                                ? "secondary"
                                : trade.tradeType === "Split"
                                  ? "outline"
                                  : "default"
                          }
                          className="text-xs"
                        >
                          {trade.tradeType}
                        </Badge>
                      </td>
                      <td className="p-2 text-xs text-white">{trade.exchange}</td>
                      <td className="p-2 text-right text-xs text-white">{(trade.iv * 100).toFixed(0)}%</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          {/* Legend */}
          <div className="text-xs text-gray-300 space-y-2">
            <p>
              <strong>Live Flow Tape:</strong> Real-time options trades with detailed execution information.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <strong>Trade Types:</strong>
                <ul className="list-disc list-inside mt-1 space-y-1">
                  <li>
                    <span className="text-red-400">Sweep:</span> Aggressive multi-exchange order
                  </li>
                  <li>
                    <span className="text-gray-400">Block:</span> Large institutional transaction
                  </li>
                  <li>
                    <span className="text-gray-400">Split:</span> Large order executed in pieces
                  </li>
                  <li>
                    <span className="text-blue-400">Floor:</span> Exchange floor transaction
                  </li>
                </ul>
              </div>
              <div>
                <strong>Visual Indicators:</strong>
                <ul className="list-disc list-inside mt-1 space-y-1">
                  <li>
                    <span className="text-green-400">Green highlight:</span> Recent trades (&lt;10s)
                  </li>
                  <li>
                    <span className="text-yellow-400">Yellow tint:</span> Unusual size/premium
                  </li>
                  <li>
                    <span className="text-green-400">↗ Green arrow:</span> Call options
                  </li>
                  <li>
                    <span className="text-red-400">↘ Red arrow:</span> Put options
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
