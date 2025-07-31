"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Download, RefreshCw, ZoomIn } from "lucide-react"

// Mock data for the scatter plot
const mockData = {
  trades: [
    {
      id: 1,
      time: "09:35",
      ticker: "SPX",
      size: 50000,
      price: 4967.23,
      premium: 12.4,
      sentiment: "bullish",
      type: "Block Print",
    },
    {
      id: 2,
      time: "10:15",
      ticker: "QQQ",
      size: 125000,
      price: 456.78,
      premium: 0.2,
      sentiment: "neutral",
      type: "Dark Pool",
    },
    {
      id: 3,
      time: "10:42",
      ticker: "AAPL",
      size: 75000,
      price: 187.45,
      premium: -1.8,
      sentiment: "bearish",
      type: "Block Print",
    },
    {
      id: 4,
      time: "11:05",
      ticker: "MSFT",
      size: 35000,
      price: 412.67,
      premium: 3.5,
      sentiment: "bullish",
      type: "Dark Pool",
    },
    {
      id: 5,
      time: "11:23",
      ticker: "NVDA",
      size: 90000,
      price: 925.34,
      premium: 8.7,
      sentiment: "bullish",
      type: "Block Print",
    },
    {
      id: 6,
      time: "11:47",
      ticker: "AMZN",
      size: 42000,
      price: 178.92,
      premium: 0.5,
      sentiment: "neutral",
      type: "Dark Pool",
    },
    {
      id: 7,
      time: "12:10",
      ticker: "TSLA",
      size: 65000,
      price: 175.23,
      premium: -4.2,
      sentiment: "bearish",
      type: "Block Print",
    },
    {
      id: 8,
      time: "12:35",
      ticker: "META",
      size: 55000,
      price: 485.12,
      premium: 5.3,
      sentiment: "bullish",
      type: "Dark Pool",
    },
    {
      id: 9,
      time: "13:05",
      ticker: "AMD",
      size: 80000,
      price: 172.45,
      premium: 2.1,
      sentiment: "bullish",
      type: "Block Print",
    },
    {
      id: 10,
      time: "13:22",
      ticker: "GOOGL",
      size: 30000,
      price: 175.67,
      premium: -0.8,
      sentiment: "bearish",
      type: "Dark Pool",
    },
    {
      id: 11,
      time: "13:45",
      ticker: "SPY",
      size: 110000,
      price: 497.23,
      premium: 1.5,
      sentiment: "bullish",
      type: "Block Print",
    },
    {
      id: 12,
      time: "14:10",
      ticker: "IWM",
      size: 95000,
      price: 202.34,
      premium: -2.3,
      sentiment: "bearish",
      type: "Dark Pool",
    },
    {
      id: 13,
      time: "14:30",
      ticker: "XLF",
      size: 150000,
      price: 39.45,
      premium: 0.7,
      sentiment: "neutral",
      type: "Block Print",
    },
    {
      id: 14,
      time: "14:55",
      ticker: "XLE",
      size: 85000,
      price: 85.67,
      premium: 3.2,
      sentiment: "bullish",
      type: "Dark Pool",
    },
    {
      id: 15,
      time: "15:15",
      ticker: "QQQ",
      size: 70000,
      price: 457.89,
      premium: -1.1,
      sentiment: "bearish",
      type: "Block Print",
    },
    {
      id: 16,
      time: "15:30",
      ticker: "SPX",
      size: 45000,
      price: 4970.12,
      premium: 4.5,
      sentiment: "bullish",
      type: "Dark Pool",
    },
  ],
  timeLabels: ["09:30", "10:30", "11:30", "12:30", "13:30", "14:30", "15:30", "16:00"],
  sizeLabels: ["0", "50K", "100K", "150K", "200K"],
}

export function UnusualTradesScatter() {
  const [activeTab, setActiveTab] = useState("scatter")
  const [timeFilter, setTimeFilter] = useState("all")
  const [typeFilter, setTypeFilter] = useState("all")

  // Filter data based on selected filters
  const filteredData = mockData.trades.filter((trade) => {
    // Filter by time
    if (
      timeFilter === "morning" &&
      !trade.time.startsWith("0") &&
      !trade.time.startsWith("10") &&
      !trade.time.startsWith("11")
    )
      return false
    if (timeFilter === "midday" && !trade.time.startsWith("12") && !trade.time.startsWith("13")) return false
    if (timeFilter === "afternoon" && !trade.time.startsWith("14") && !trade.time.startsWith("15")) return false

    // Filter by type
    if (typeFilter === "block" && trade.type !== "Block Print") return false
    if (typeFilter === "dark" && trade.type !== "Dark Pool") return false

    return true
  })

  // Calculate summary statistics
  const totalTrades = filteredData.length
  const totalSize = filteredData.reduce((sum, trade) => sum + trade.size, 0)
  const avgSize = totalTrades > 0 ? totalSize / totalTrades : 0
  const blockCount = filteredData.filter((trade) => trade.type === "Block Print").length
  const darkPoolCount = filteredData.filter((trade) => trade.type === "Dark Pool").length
  const bullishCount = filteredData.filter((trade) => trade.sentiment === "bullish").length
  const bearishCount = filteredData.filter((trade) => trade.sentiment === "bearish").length

  // Get sentiment color
  const getSentimentColor = (sentiment) => {
    switch (sentiment) {
      case "bullish":
        return "#22c55e" // green
      case "bearish":
        return "#ef4444" // red
      case "neutral":
        return "#f59e0b" // amber
      default:
        return "#94a3b8" // slate
    }
  }

  // Get trade type marker
  const getTradeTypeMarker = (type) => {
    return type === "Block Print" ? "■" : "●"
  }

  return (
    <Card className="shadow-md">
      <CardHeader className="pb-2">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <CardTitle className="text-xl">Unusual Trades Analysis</CardTitle>
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <span>Data delayed 15 min</span>
            <Button variant="ghost" size="icon" className="h-8 w-8">
              <RefreshCw className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* Summary statistics */}
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2 mt-2 text-sm">
          <div className="bg-muted/50 p-2 rounded-md">
            <div className="text-muted-foreground">Trades</div>
            <div className="font-medium">{totalTrades}</div>
          </div>
          <div className="bg-muted/50 p-2 rounded-md">
            <div className="text-muted-foreground">Avg Size</div>
            <div className="font-medium">{avgSize.toLocaleString(undefined, { maximumFractionDigits: 0 })}</div>
          </div>
          <div className="bg-muted/50 p-2 rounded-md">
            <div className="text-muted-foreground">Block Prints</div>
            <div className="font-medium">{blockCount}</div>
          </div>
          <div className="bg-muted/50 p-2 rounded-md">
            <div className="text-muted-foreground">Dark Pool</div>
            <div className="font-medium">{darkPoolCount}</div>
          </div>
          <div className="bg-muted/50 p-2 rounded-md">
            <div className="text-muted-foreground">Bullish</div>
            <div className="font-medium text-green-500">{bullishCount}</div>
          </div>
          <div className="bg-muted/50 p-2 rounded-md">
            <div className="text-muted-foreground">Bearish</div>
            <div className="font-medium text-red-500">{bearishCount}</div>
          </div>
        </div>

        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-2 mt-4">
          <Select value={timeFilter} onValueChange={setTimeFilter}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="Time Period" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Day</SelectItem>
              <SelectItem value="morning">Morning (9:30-11:59)</SelectItem>
              <SelectItem value="midday">Midday (12:00-13:59)</SelectItem>
              <SelectItem value="afternoon">Afternoon (14:00-16:00)</SelectItem>
            </SelectContent>
          </Select>
          <Select value={typeFilter} onValueChange={setTypeFilter}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="Trade Type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Types</SelectItem>
              <SelectItem value="block">Block Prints</SelectItem>
              <SelectItem value="dark">Dark Pool</SelectItem>
            </SelectContent>
          </Select>
          <div className="flex-1"></div>
          <Button variant="outline" size="icon">
            <ZoomIn className="h-4 w-4" />
          </Button>
          <Button variant="outline" size="icon">
            <Download className="h-4 w-4" />
          </Button>
        </div>
      </CardHeader>

      <CardContent>
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="mb-4">
            <TabsTrigger value="scatter">Scatter Plot</TabsTrigger>
            <TabsTrigger value="summary">Summary</TabsTrigger>
          </TabsList>

          <TabsContent value="scatter" className="mt-0">
            <div className="relative w-full h-[400px] bg-muted/30 rounded-md overflow-hidden">
              {/* Y-axis labels */}
              <div className="absolute left-0 top-0 bottom-0 w-10 flex flex-col justify-between text-xs text-muted-foreground py-6">
                {mockData.sizeLabels.map((label, i) => (
                  <div key={i} className="text-right pr-2">
                    {label}
                  </div>
                ))}
              </div>

              {/* X-axis labels */}
              <div className="absolute left-10 right-0 bottom-0 h-6 flex justify-between text-xs text-muted-foreground px-6">
                {mockData.timeLabels.map((label, i) => (
                  <div key={i}>{label}</div>
                ))}
              </div>

              {/* Horizontal grid lines */}
              <div className="absolute left-10 right-0 top-0 bottom-6 flex flex-col justify-between px-6">
                {mockData.sizeLabels.map((_, i) => (
                  <div key={i} className="border-b border-gray-700 w-full"></div>
                ))}
              </div>

              {/* Vertical grid lines */}
              <div className="absolute left-10 right-0 top-0 bottom-6 flex justify-between px-6">
                {mockData.timeLabels.map((_, i) => (
                  <div key={i} className="border-r border-gray-700 h-full"></div>
                ))}
              </div>

              {/* Plot area */}
              <div className="absolute left-10 right-0 top-0 bottom-6 px-6 py-6">
                {/* Data points */}
                {filteredData.map((trade) => {
                  // Calculate position based on time and size
                  const timeIndex = mockData.timeLabels.findIndex(
                    (t) =>
                      t.split(":")[0] === trade.time.split(":")[0] ||
                      Number.parseInt(t.split(":")[0]) > Number.parseInt(trade.time.split(":")[0]),
                  )
                  const prevTimeLabel = timeIndex > 0 ? mockData.timeLabels[timeIndex - 1] : "09:30"
                  const nextTimeLabel = mockData.timeLabels[timeIndex]

                  const prevHour = Number.parseInt(prevTimeLabel.split(":")[0])
                  const prevMin = Number.parseInt(prevTimeLabel.split(":")[1])
                  const nextHour = Number.parseInt(nextTimeLabel.split(":")[0])
                  const nextMin = Number.parseInt(nextTimeLabel.split(":")[1])
                  const tradeHour = Number.parseInt(trade.time.split(":")[0])
                  const tradeMin = Number.parseInt(trade.time.split(":")[1])

                  const prevTimeMinutes = prevHour * 60 + prevMin
                  const nextTimeMinutes = nextHour * 60 + nextMin
                  const tradeTimeMinutes = tradeHour * 60 + tradeMin

                  const timeRange = nextTimeMinutes - prevTimeMinutes
                  const timePosition = (tradeTimeMinutes - prevTimeMinutes) / timeRange

                  const xPos = ((timeIndex - 1 + timePosition) / (mockData.timeLabels.length - 1)) * 100

                  // Size position (y-axis)
                  const maxSize = 200000 // Based on the sizeLabels
                  const yPos = 100 - (trade.size / maxSize) * 100

                  // Bubble size based on premium (absolute value)
                  const bubbleSize = 10 + Math.abs(trade.premium) * 2

                  return (
                    <div
                      key={trade.id}
                      className="absolute transform -translate-x-1/2 -translate-y-1/2 flex items-center justify-center"
                      style={{
                        left: `${xPos}%`,
                        top: `${yPos}%`,
                        width: `${bubbleSize}px`,
                        height: `${bubbleSize}px`,
                        backgroundColor: getSentimentColor(trade.sentiment),
                        borderRadius: trade.type === "Dark Pool" ? "50%" : "0%",
                        opacity: 0.7,
                      }}
                      title={`${trade.ticker} - ${trade.size.toLocaleString()} @ $${trade.price} - ${trade.type}`}
                    >
                      <span className="text-xs font-bold text-white">{trade.ticker.substring(0, 2)}</span>
                    </div>
                  )
                })}
              </div>

              {/* Legend */}
              <div className="absolute top-2 right-2 bg-background/80 p-2 rounded-md text-xs">
                <div className="flex items-center gap-2 mb-1">
                  <span className="inline-block w-3 h-3 bg-green-500 rounded-sm"></span>
                  <span>Bullish</span>
                </div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="inline-block w-3 h-3 bg-red-500 rounded-sm"></span>
                  <span>Bearish</span>
                </div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="inline-block w-3 h-3 bg-amber-500 rounded-sm"></span>
                  <span>Neutral</span>
                </div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="inline-block w-3 h-3 bg-slate-400"></span>
                  <span>Block Print</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="inline-block w-3 h-3 bg-slate-400 rounded-full"></span>
                  <span>Dark Pool</span>
                </div>
              </div>
            </div>

            {/* Data source limitations notice */}
            <div className="mt-4 text-xs text-muted-foreground">
              <p>Showing most recent 100 unusual trades due to data source limitations. Data delayed by 15 minutes.</p>
              <p>
                Bubble size represents premium/discount to VWAP. Shape indicates trade type (square = block print,
                circle = dark pool).
              </p>
            </div>
          </TabsContent>

          <TabsContent value="summary" className="mt-0">
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-muted/30 p-4 rounded-md">
                  <h3 className="text-sm font-medium mb-2">Top Tickers by Unusual Activity</h3>
                  <div className="space-y-2">
                    {["SPX", "QQQ", "NVDA", "AAPL", "TSLA"].map((ticker, i) => (
                      <div key={i} className="flex items-center justify-between">
                        <span className="font-medium">{ticker}</span>
                        <Badge variant={i < 2 ? "destructive" : i < 4 ? "warning" : "outline"}>
                          {["Very High", "High", "Medium", "Medium", "Low"][i]}
                        </Badge>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-muted/30 p-4 rounded-md">
                  <h3 className="text-sm font-medium mb-2">Sentiment Analysis</h3>
                  <div className="flex items-center h-8 mb-4 bg-muted rounded-md overflow-hidden">
                    <div
                      className="h-full bg-green-500"
                      style={{ width: `${(bullishCount / totalTrades) * 100}%` }}
                    ></div>
                    <div
                      className="h-full bg-amber-500"
                      style={{ width: `${((totalTrades - bullishCount - bearishCount) / totalTrades) * 100}%` }}
                    ></div>
                    <div
                      className="h-full bg-red-500"
                      style={{ width: `${(bearishCount / totalTrades) * 100}%` }}
                    ></div>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span>Bullish: {Math.round((bullishCount / totalTrades) * 100)}%</span>
                    <span>
                      Neutral: {Math.round(((totalTrades - bullishCount - bearishCount) / totalTrades) * 100)}%
                    </span>
                    <span>Bearish: {Math.round((bearishCount / totalTrades) * 100)}%</span>
                  </div>
                </div>
              </div>

              <div className="bg-muted/30 p-4 rounded-md">
                <h3 className="text-sm font-medium mb-2">Largest Unusual Trades Today</h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-gray-700">
                        <th className="text-left p-2">Time</th>
                        <th className="text-left p-2">Ticker</th>
                        <th className="text-right p-2">Size</th>
                        <th className="text-right p-2">Price</th>
                        <th className="text-left p-2">Type</th>
                        <th className="text-left p-2">Sentiment</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredData
                        .sort((a, b) => b.size - a.size)
                        .slice(0, 5)
                        .map((trade) => (
                          <tr key={trade.id} className="border-b border-gray-700">
                            <td className="p-2 font-mono">{trade.time}</td>
                            <td className="p-2 font-medium">{trade.ticker}</td>
                            <td className="p-2 text-right">{trade.size.toLocaleString()}</td>
                            <td className="p-2 text-right">${trade.price.toFixed(2)}</td>
                            <td className="p-2">
                              <Badge variant={trade.type === "Block Print" ? "destructive" : "secondary"}>
                                {trade.type}
                              </Badge>
                            </td>
                            <td className="p-2">
                              <Badge
                                variant={
                                  trade.sentiment === "bullish"
                                    ? "success"
                                    : trade.sentiment === "bearish"
                                      ? "destructive"
                                      : "secondary"
                                }
                              >
                                {trade.sentiment}
                              </Badge>
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  )
}
