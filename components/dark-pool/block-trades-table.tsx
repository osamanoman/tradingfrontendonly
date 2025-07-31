"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ArrowUpDown, Download, RefreshCw, Search } from "lucide-react"

// Mock data with more comprehensive trade information
const mockData = [
  {
    id: "1",
    time: "15:42:23",
    ticker: "SPX",
    size: 50000,
    price: 4967.23,
    value: 248361500,
    type: "Block Print",
    exchange: "CBOE",
    sentiment: "bullish",
    premium: 12.4,
    vwap: 4965.78,
    impact: "high",
    darkPoolPercent: 85,
  },
  {
    id: "2",
    time: "15:38:15",
    ticker: "QQQ",
    size: 125000,
    price: 456.78,
    value: 57097500,
    type: "Dark Pool",
    exchange: "ATS",
    sentiment: "neutral",
    premium: 0.2,
    vwap: 456.65,
    impact: "medium",
    darkPoolPercent: 100,
  },
  {
    id: "3",
    time: "15:35:42",
    ticker: "AAPL",
    size: 75000,
    price: 187.45,
    value: 14058750,
    type: "Block Print",
    exchange: "NYSE",
    sentiment: "bearish",
    premium: -1.8,
    vwap: 188.12,
    impact: "medium",
    darkPoolPercent: 65,
  },
  {
    id: "4",
    time: "15:30:18",
    ticker: "MSFT",
    size: 35000,
    price: 412.67,
    value: 14443450,
    type: "Dark Pool",
    exchange: "ATS",
    sentiment: "bullish",
    premium: 3.5,
    vwap: 411.25,
    impact: "low",
    darkPoolPercent: 100,
  },
  {
    id: "5",
    time: "15:28:05",
    ticker: "NVDA",
    size: 90000,
    price: 925.34,
    value: 83280600,
    type: "Block Print",
    exchange: "NASDAQ",
    sentiment: "bullish",
    premium: 8.7,
    vwap: 922.15,
    impact: "high",
    darkPoolPercent: 78,
  },
  {
    id: "6",
    time: "15:25:47",
    ticker: "AMZN",
    size: 42000,
    price: 178.92,
    value: 7514640,
    type: "Dark Pool",
    exchange: "ATS",
    sentiment: "neutral",
    premium: 0.5,
    vwap: 178.75,
    impact: "low",
    darkPoolPercent: 100,
  },
  {
    id: "7",
    time: "15:22:33",
    ticker: "TSLA",
    size: 65000,
    price: 175.23,
    value: 11389950,
    type: "Block Print",
    exchange: "NASDAQ",
    sentiment: "bearish",
    premium: -4.2,
    vwap: 176.85,
    impact: "medium",
    darkPoolPercent: 72,
  },
]

export function BlockTradesTable() {
  const [activeTab, setActiveTab] = useState("all")
  const [sortConfig, setSortConfig] = useState({ key: "time", direction: "desc" })
  const [searchQuery, setSearchQuery] = useState("")
  const [selectedExchange, setSelectedExchange] = useState("all")
  const [selectedImpact, setSelectedImpact] = useState("all")

  // Filter data based on active tab, search query, and filters
  const filteredData = mockData.filter((trade) => {
    // Filter by tab
    if (activeTab === "block" && trade.type !== "Block Print") return false
    if (activeTab === "dark" && trade.type !== "Dark Pool") return false

    // Filter by search query
    if (searchQuery && !trade.ticker.toLowerCase().includes(searchQuery.toLowerCase())) return false

    // Filter by exchange
    if (selectedExchange !== "all" && trade.exchange !== selectedExchange) return false

    // Filter by impact
    if (selectedImpact !== "all" && trade.impact !== selectedImpact) return false

    return true
  })

  // Sort data
  const sortedData = [...filteredData].sort((a, b) => {
    if (a[sortConfig.key] < b[sortConfig.key]) {
      return sortConfig.direction === "asc" ? -1 : 1
    }
    if (a[sortConfig.key] > b[sortConfig.key]) {
      return sortConfig.direction === "asc" ? 1 : -1
    }
    return 0
  })

  // Handle sort
  const handleSort = (key) => {
    setSortConfig({
      key,
      direction: sortConfig.key === key && sortConfig.direction === "asc" ? "desc" : "asc",
    })
  }

  // Calculate summary statistics
  const totalTrades = sortedData.length
  const totalValue = sortedData.reduce((sum, trade) => sum + trade.value, 0)
  const blockPrintCount = sortedData.filter((trade) => trade.type === "Block Print").length
  const darkPoolCount = sortedData.filter((trade) => trade.type === "Dark Pool").length
  const bullishCount = sortedData.filter((trade) => trade.sentiment === "bullish").length
  const bearishCount = sortedData.filter((trade) => trade.sentiment === "bearish").length

  // Format currency
  const formatCurrency = (value) => {
    if (value >= 1000000000) {
      return `$${(value / 1000000000).toFixed(2)}B`
    } else if (value >= 1000000) {
      return `$${(value / 1000000).toFixed(2)}M`
    } else if (value >= 1000) {
      return `$${(value / 1000).toFixed(2)}K`
    } else {
      return `$${value.toFixed(2)}`
    }
  }

  // Get sentiment badge variant
  const getSentimentVariant = (sentiment) => {
    switch (sentiment) {
      case "bullish":
        return "success"
      case "bearish":
        return "destructive"
      case "neutral":
        return "secondary"
      default:
        return "secondary"
    }
  }

  // Get impact badge variant
  const getImpactVariant = (impact) => {
    switch (impact) {
      case "high":
        return "destructive"
      case "medium":
        return "warning"
      case "low":
        return "outline"
      default:
        return "outline"
    }
  }

  return (
    <Card className="shadow-md">
      <CardHeader className="pb-2">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <CardTitle className="text-xl">Block & Unusual Trades</CardTitle>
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
            <div className="text-muted-foreground">Total Value</div>
            <div className="font-medium">{formatCurrency(totalValue)}</div>
          </div>
          <div className="bg-muted/50 p-2 rounded-md">
            <div className="text-muted-foreground">Block Prints</div>
            <div className="font-medium">{blockPrintCount}</div>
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
          <div className="relative flex-1">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search ticker..."
              className="pl-8"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <Select value={selectedExchange} onValueChange={setSelectedExchange}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="Exchange" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Exchanges</SelectItem>
              <SelectItem value="CBOE">CBOE</SelectItem>
              <SelectItem value="NYSE">NYSE</SelectItem>
              <SelectItem value="NASDAQ">NASDAQ</SelectItem>
              <SelectItem value="ATS">ATS (Dark Pool)</SelectItem>
            </SelectContent>
          </Select>
          <Select value={selectedImpact} onValueChange={setSelectedImpact}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="Impact" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Impact Levels</SelectItem>
              <SelectItem value="high">High Impact</SelectItem>
              <SelectItem value="medium">Medium Impact</SelectItem>
              <SelectItem value="low">Low Impact</SelectItem>
            </SelectContent>
          </Select>
          <Button variant="outline" size="icon">
            <Download className="h-4 w-4" />
          </Button>
        </div>
      </CardHeader>

      <CardContent>
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="mb-4">
            <TabsTrigger value="all">All Trades</TabsTrigger>
            <TabsTrigger value="block">Block Prints</TabsTrigger>
            <TabsTrigger value="dark">Dark Pool</TabsTrigger>
          </TabsList>

          <TabsContent value={activeTab} className="mt-0">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-gray-600">
                    <th className="text-left p-2 text-gray-300">
                      <Button variant="ghost" size="sm" onClick={() => handleSort("time")} className="h-8 px-2">
                        Time
                        <ArrowUpDown className="ml-1 h-3 w-3" />
                      </Button>
                    </th>
                    <th className="text-left p-2 text-gray-300">
                      <Button variant="ghost" size="sm" onClick={() => handleSort("ticker")} className="h-8 px-2">
                        Ticker
                        <ArrowUpDown className="ml-1 h-3 w-3" />
                      </Button>
                    </th>
                    <th className="text-right p-2 text-gray-300">
                      <Button variant="ghost" size="sm" onClick={() => handleSort("size")} className="h-8 px-2">
                        Size
                        <ArrowUpDown className="ml-1 h-3 w-3" />
                      </Button>
                    </th>
                    <th className="text-right p-2 text-gray-300">
                      <Button variant="ghost" size="sm" onClick={() => handleSort("price")} className="h-8 px-2">
                        Price
                        <ArrowUpDown className="ml-1 h-3 w-3" />
                      </Button>
                    </th>
                    <th className="text-right p-2 text-gray-300">
                      <Button variant="ghost" size="sm" onClick={() => handleSort("value")} className="h-8 px-2">
                        Value
                        <ArrowUpDown className="ml-1 h-3 w-3" />
                      </Button>
                    </th>
                    <th className="text-left p-2 text-gray-300">Type</th>
                    <th className="text-left p-2 text-gray-300">Sentiment</th>
                    <th className="text-left p-2 text-gray-300">Impact</th>
                  </tr>
                </thead>
                <tbody>
                  {sortedData.length > 0 ? (
                    sortedData.map((trade) => (
                      <tr key={trade.id} className="border-b border-gray-700 hover:bg-muted/50">
                        <td className="p-2 font-mono text-sm text-white">{trade.time}</td>
                        <td className="p-2 font-medium text-white">{trade.ticker}</td>
                        <td className="p-2 text-right font-medium text-white">{trade.size.toLocaleString()}</td>
                        <td className="p-2 text-right text-white">${trade.price.toFixed(2)}</td>
                        <td className="p-2 text-right text-white">{formatCurrency(trade.value)}</td>
                        <td className="p-2">
                          <Badge variant={trade.type === "Block Print" ? "destructive" : "secondary"}>
                            {trade.type}
                          </Badge>
                        </td>
                        <td className="p-2">
                          <Badge variant={getSentimentVariant(trade.sentiment)}>{trade.sentiment}</Badge>
                        </td>
                        <td className="p-2">
                          <Badge variant={getImpactVariant(trade.impact)}>{trade.impact}</Badge>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={8} className="p-4 text-center text-muted-foreground">
                        No trades found matching your filters
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Data source limitations notice */}
            <div className="mt-4 text-xs text-muted-foreground">
              <p>Showing most recent 100 trades due to data source limitations. Data delayed by 15 minutes.</p>
            </div>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  )
}
