"use client"

import type React from "react"
import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet"
import {
  TrendingUp,
  TrendingDown,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  Target,
  Zap,
  Filter,
  ChevronDown,
  X,
} from "lucide-react"
import { cn } from "@/lib/utils"

// Available ticker options
const tickers = [
  { value: "SPX", label: "SPX" },
  { value: "NDX", label: "NDX" },
  { value: "RUT", label: "RUT" },
  { value: "SPY", label: "SPY" },
  { value: "QQQ", label: "QQQ" },
  { value: "IWM", label: "IWM" },
  { value: "AAPL", label: "AAPL" },
  { value: "MSFT", label: "MSFT" },
  { value: "AMZN", label: "AMZN" },
  { value: "GOOGL", label: "GOOGL" },
  { value: "TSLA", label: "TSLA" },
  { value: "NVDA", label: "NVDA" },
  { value: "META", label: "META" },
]

// Available expiry options
const expiryDates = [
  { value: "0dte", label: "0 DTE" },
  { value: "1dte", label: "1 DTE" },
  { value: "weekly", label: "Weekly" },
  { value: "monthly", label: "Monthly" },
  { value: "all", label: "All Expiries" },
]

interface MarketSummaryData {
  ticker: string
  spotPrice: number
  change: number
  changePercent: number
  volume: number
  openInterest: number
  putCallRatio: number
  impliedVol: number
  ivPercentile: number
  maxGammaStrike: number
  maxPainStrike: number
  topOIStrike: number
  gammaLevel: number
  supportLevel: number
  resistanceLevel: number
  nextExpiry: string
  status: "bullish" | "bearish" | "neutral"
  riskLevel: "low" | "medium" | "high"
  ivSeverity: "low" | "medium" | "high"
}

const mockData: MarketSummaryData[] = [
  {
    ticker: "SPX",
    spotPrice: 4967.23,
    change: 42.15,
    changePercent: 0.857,
    volume: 1847392,
    openInterest: 2847392,
    putCallRatio: 0.87,
    impliedVol: 18.45,
    ivPercentile: 67,
    maxGammaStrike: 5000,
    maxPainStrike: 4950,
    topOIStrike: 4950,
    gammaLevel: 2.34,
    supportLevel: 4920,
    resistanceLevel: 5000,
    nextExpiry: "0DTE",
    status: "bullish",
    riskLevel: "medium",
    ivSeverity: "medium",
  },
  {
    ticker: "NDX",
    spotPrice: 18456.78,
    change: -123.45,
    changePercent: -0.664,
    volume: 834567,
    openInterest: 1234567,
    putCallRatio: 1.23,
    impliedVol: 22.78,
    ivPercentile: 45,
    maxGammaStrike: 18500,
    maxPainStrike: 18400,
    topOIStrike: 18400,
    gammaLevel: -1.87,
    supportLevel: 18300,
    resistanceLevel: 18500,
    nextExpiry: "1DTE",
    status: "bearish",
    riskLevel: "high",
    ivSeverity: "low",
  },
  {
    ticker: "RUT",
    spotPrice: 2089.45,
    change: 8.34,
    changePercent: 0.401,
    volume: 567890,
    openInterest: 987654,
    putCallRatio: 0.95,
    impliedVol: 25.12,
    ivPercentile: 78,
    maxGammaStrike: 2100,
    maxPainStrike: 2080,
    topOIStrike: 2080,
    gammaLevel: 1.45,
    supportLevel: 2060,
    resistanceLevel: 2100,
    nextExpiry: "0DTE",
    status: "neutral",
    riskLevel: "low",
    ivSeverity: "high",
  },
  {
    ticker: "QQQ",
    spotPrice: 456.78,
    change: -5.67,
    changePercent: -1.226,
    volume: 2345678,
    openInterest: 3456789,
    putCallRatio: 1.15,
    impliedVol: 19.87,
    ivPercentile: 52,
    maxGammaStrike: 460,
    maxPainStrike: 455,
    topOIStrike: 455,
    gammaLevel: -0.89,
    supportLevel: 450,
    resistanceLevel: 465,
    nextExpiry: "0DTE",
    status: "bearish",
    riskLevel: "medium",
    ivSeverity: "medium",
  },
  {
    ticker: "IWM",
    spotPrice: 198.45,
    change: 2.15,
    changePercent: 1.095,
    volume: 1234567,
    openInterest: 1876543,
    putCallRatio: 0.78,
    impliedVol: 28.34,
    ivPercentile: 89,
    maxGammaStrike: 200,
    maxPainStrike: 195,
    topOIStrike: 200,
    gammaLevel: 3.21,
    supportLevel: 195,
    resistanceLevel: 205,
    nextExpiry: "1DTE",
    status: "bullish",
    riskLevel: "high",
    ivSeverity: "high",
  },
]

type SortField = keyof MarketSummaryData
type SortDirection = "asc" | "desc"

export function MarketSummaryTable() {
  // Local filter state
  const [selectedTickers, setSelectedTickers] = useState<string[]>(["SPX", "NDX", "RUT"])
  const [selectedExpiry, setSelectedExpiry] = useState<string>("0dte")
  const [contractType, setContractType] = useState<string>("both")
  const [isLiveData] = useState<boolean>(true)

  // UI state
  const [tickerDropdownOpen, setTickerDropdownOpen] = useState(false)
  const [expiryDropdownOpen, setExpiryDropdownOpen] = useState(false)

  // Sorting state
  const [sortField, setSortField] = useState<SortField>("ticker")
  const [sortDirection, setSortDirection] = useState<SortDirection>("asc")

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection(sortDirection === "asc" ? "desc" : "asc")
    } else {
      setSortField(field)
      setSortDirection("asc")
    }
  }

  const toggleTicker = (ticker: string) => {
    if (selectedTickers.includes(ticker)) {
      setSelectedTickers(selectedTickers.filter((t) => t !== ticker))
    } else {
      setSelectedTickers([...selectedTickers, ticker])
    }
  }

  const removeTicker = (ticker: string) => {
    setSelectedTickers(selectedTickers.filter((t) => t !== ticker))
  }

  const getExpiryLabel = () => {
    return expiryDates.find((exp) => exp.value === selectedExpiry)?.label || "Select Expiry"
  }

  const sortedData = [...mockData].sort((a, b) => {
    const aVal = a[sortField]
    const bVal = b[sortField]

    if (typeof aVal === "string" && typeof bVal === "string") {
      return sortDirection === "asc" ? aVal.localeCompare(bVal) : bVal.localeCompare(aVal)
    }

    if (typeof aVal === "number" && typeof bVal === "number") {
      return sortDirection === "asc" ? aVal - bVal : bVal - aVal
    }

    return 0
  })

  const filteredData =
    selectedTickers.length > 0 ? sortedData.filter((item) => selectedTickers.includes(item.ticker)) : sortedData

  const SortButton = ({ field, children }: { field: SortField; children: React.ReactNode }) => (
    <Button
      variant="ghost"
      size="sm"
      className="h-auto p-1 text-white/70 hover:text-white hover:bg-[#2B2B37] font-semibold transition-all duration-150"
      onClick={() => handleSort(field)}
    >
      <div className="flex items-center space-x-1">
        <span>{children}</span>
        {sortField === field ? (
          sortDirection === "asc" ? (
            <ArrowUp className="h-3 w-3 text-[#2EF4A6] transition-transform duration-150" />
          ) : (
            <ArrowDown className="h-3 w-3 text-[#2EF4A6] transition-transform duration-150" />
          )
        ) : (
          <ArrowUpDown className="h-3 w-3 opacity-30" />
        )}
      </div>
    </Button>
  )

  const getIVSeverityChip = (severity: string) => {
    const variants = {
      high: "bg-[#FF5C5C] text-white",
      medium: "bg-[#F2C94C] text-[#0E0E12]",
      low: "bg-[#2EF4A6] text-[#0E0E12]",
    }
    const labels = {
      high: "HIGH IV",
      medium: "MED IV",
      low: "LOW IV",
    }
    return {
      className: variants[severity as keyof typeof variants] || variants.medium,
      label: labels[severity as keyof typeof labels] || "MED IV",
    }
  }

  const getStatusPill = (status: string) => {
    const variants = {
      bullish: "bg-[#2EF4A6] text-[#0E0E12]",
      bearish: "bg-[#FF5C5C] text-white",
      neutral: "bg-[#2B2B37] text-white",
    }
    return variants[status as keyof typeof variants] || variants.neutral
  }

  const getGammaGradient = (level: number) => {
    const intensity = Math.min(Math.abs(level) / 5, 1)
    if (level > 0) {
      return `rgba(46, 244, 166, ${intensity * 0.3})`
    } else {
      return `rgba(255, 92, 92, ${intensity * 0.3})`
    }
  }

  const getIVGradient = (percentile: number) => {
    if (percentile >= 80) {
      return `rgba(255, 92, 92, ${((percentile - 80) / 20) * 0.3})`
    } else if (percentile <= 20) {
      return `rgba(46, 244, 166, ${((20 - percentile) / 20) * 0.3})`
    }
    return "transparent"
  }

  // Mobile Filter Content
  const FilterContent = () => (
    <div className="space-y-6">
      {/* Mobile Ticker Filter */}
      <div className="space-y-3">
        <label className="text-sm font-semibold text-white">Tickers</label>
        <div className="grid grid-cols-3 gap-2">
          {tickers.map((ticker) => (
            <Button
              key={ticker.value}
              variant={selectedTickers.includes(ticker.value) ? "default" : "outline"}
              size="sm"
              onClick={() => toggleTicker(ticker.value)}
              className={cn(
                "h-9 text-sm font-medium transition-all duration-150",
                selectedTickers.includes(ticker.value)
                  ? "bg-[#2EF4A6] text-[#0E0E12] hover:bg-[#2EF4A6]/90"
                  : "border-[#2B2B37] text-white hover:bg-[#16161D]",
              )}
            >
              {ticker.label}
            </Button>
          ))}
        </div>
      </div>

      {/* Mobile Expiry Filter */}
      <div className="space-y-3">
        <label className="text-sm font-semibold text-white">Expiry</label>
        <div className="grid grid-cols-2 gap-2">
          {expiryDates.map((expiry) => (
            <Button
              key={expiry.value}
              variant={selectedExpiry === expiry.value ? "default" : "outline"}
              size="sm"
              onClick={() => setSelectedExpiry(expiry.value)}
              className={cn(
                "h-9 text-sm font-medium transition-all duration-150",
                selectedExpiry === expiry.value
                  ? "bg-[#2EF4A6] text-[#0E0E12] hover:bg-[#2EF4A6]/90"
                  : "border-[#2B2B37] text-white hover:bg-[#16161D]",
              )}
            >
              {expiry.label}
            </Button>
          ))}
        </div>
      </div>

      {/* Mobile Contract Type Filter */}
      <div className="space-y-3">
        <label className="text-sm font-semibold text-white">Contract Type</label>
        <div className="grid grid-cols-3 gap-2">
          {["calls", "both", "puts"].map((type) => (
            <Button
              key={type}
              variant={contractType === type ? "default" : "outline"}
              size="sm"
              onClick={() => setContractType(type)}
              className={cn(
                "h-9 text-sm font-medium transition-all duration-150 capitalize",
                contractType === type
                  ? "bg-[#2EF4A6] text-[#0E0E12] hover:bg-[#2EF4A6]/90"
                  : "border-[#2B2B37] text-white hover:bg-[#16161D]",
              )}
            >
              {type}
            </Button>
          ))}
        </div>
      </div>
    </div>
  )

  return (
    <Card className="bg-[#16161D] border-[#2B2B37]">
      <CardHeader className="pb-4">
        <div className="flex items-center justify-between">
          <CardTitle className="text-xl font-semibold text-white">Market Summary</CardTitle>
          <div className="text-sm text-white/50">
            {filteredData.length} of {mockData.length} symbols
          </div>
        </div>

        {/* Local Filter Bar */}
        <div className="mt-4">
          {/* Mobile: Sheet-based Filters */}
          <div className="block md:hidden">
            <Sheet>
              <SheetTrigger asChild>
                <Button
                  variant="outline"
                  className="w-full justify-between h-12 bg-[#16161D] border-[#2B2B37] text-white hover:bg-[#16161D]/80"
                >
                  <div className="flex items-center">
                    <Filter className="mr-2 h-4 w-4" />
                    <span className="font-medium">Filters</span>
                  </div>
                  <ChevronDown className="h-4 w-4" />
                </Button>
              </SheetTrigger>
              <SheetContent side="bottom" className="bg-[#0E0E12] border-[#2B2B37] p-6">
                <FilterContent />
              </SheetContent>
            </Sheet>
          </div>

          {/* Desktop: Command Palette Style */}
          <div className="hidden md:flex items-center gap-3 p-4 bg-[#0E0E12] border border-[#2B2B37] rounded-lg">
            {/* Ticker Pills */}
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium text-white/70 whitespace-nowrap">Tickers:</span>
              <div className="flex items-center gap-1">
                {selectedTickers.map((ticker) => (
                  <Badge
                    key={ticker}
                    className="bg-[#2EF4A6] text-[#0E0E12] hover:bg-[#2EF4A6]/90 font-semibold px-3 py-1 h-7"
                  >
                    {ticker}
                    <X
                      className="ml-1 h-3 w-3 cursor-pointer hover:text-[#0E0E12]/70"
                      onClick={() => removeTicker(ticker)}
                    />
                  </Badge>
                ))}
                <div className="relative">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setTickerDropdownOpen(!tickerDropdownOpen)}
                    className="h-7 px-2 text-white/70 hover:text-white hover:bg-[#2B2B37]"
                  >
                    <span className="text-lg">+</span>
                  </Button>
                  {tickerDropdownOpen && (
                    <div className="absolute top-8 left-0 z-50 bg-[#16161D] border border-[#2B2B37] rounded-md shadow-lg p-2 min-w-[200px]">
                      <div className="grid grid-cols-2 gap-1">
                        {tickers
                          .filter((t) => !selectedTickers.includes(t.value))
                          .map((ticker) => (
                            <Button
                              key={ticker.value}
                              variant="ghost"
                              size="sm"
                              onClick={() => {
                                toggleTicker(ticker.value)
                                setTickerDropdownOpen(false)
                              }}
                              className="h-8 justify-start text-white hover:bg-[#2B2B37]"
                            >
                              {ticker.label}
                            </Button>
                          ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Expiry Selector */}
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium text-white/70 whitespace-nowrap">Expiry:</span>
              <div className="relative">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setExpiryDropdownOpen(!expiryDropdownOpen)}
                  className="h-8 px-3 bg-[#2B2B37] text-white hover:bg-[#2B2B37]/80 font-medium"
                >
                  {getExpiryLabel()}
                  <ChevronDown className="ml-1 h-3 w-3" />
                </Button>
                {expiryDropdownOpen && (
                  <div className="absolute top-9 left-0 z-50 bg-[#16161D] border border-[#2B2B37] rounded-md shadow-lg p-1 min-w-[120px]">
                    {expiryDates.map((expiry) => (
                      <Button
                        key={expiry.value}
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setSelectedExpiry(expiry.value)
                          setExpiryDropdownOpen(false)
                        }}
                        className={cn(
                          "w-full h-8 justify-start text-sm",
                          selectedExpiry === expiry.value
                            ? "bg-[#2EF4A6] text-[#0E0E12]"
                            : "text-white hover:bg-[#2B2B37]",
                        )}
                      >
                        {expiry.label}
                      </Button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Contract Type Ghost Buttons */}
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium text-white/70 whitespace-nowrap">Type:</span>
              <div className="flex">
                {["calls", "both", "puts"].map((type, index) => (
                  <Button
                    key={type}
                    variant="ghost"
                    size="sm"
                    onClick={() => setContractType(type)}
                    className={cn(
                      "h-8 px-4 font-semibold text-xs uppercase transition-all duration-150",
                      index === 0 && "rounded-r-none",
                      index === 1 && "rounded-none border-x-0",
                      index === 2 && "rounded-l-none",
                      contractType === type
                        ? "bg-[#2EF4A6] text-[#0E0E12] hover:bg-[#2EF4A6]/90"
                        : "bg-[#2B2B37] text-white hover:bg-[#2B2B37]/80 border border-[#2B2B37]",
                    )}
                  >
                    {type}
                  </Button>
                ))}
              </div>
            </div>

            {/* Live Data Badge */}
            <div className="ml-auto">
              <Badge
                className={cn(
                  "font-semibold text-xs px-3 py-1 h-7 transition-all duration-150",
                  isLiveData
                    ? "bg-[#2EF4A6]/20 text-[#2EF4A6] border border-[#2EF4A6]/30"
                    : "bg-[#2B2B37] text-white/70 border border-[#2B2B37]",
                )}
                aria-live="polite"
              >
                <div
                  className={cn(
                    "w-2 h-2 rounded-full mr-2 transition-all duration-150",
                    isLiveData ? "bg-[#2EF4A6] animate-pulse" : "bg-white/30",
                  )}
                />
                Live Data
              </Badge>
            </div>
          </div>
        </div>
      </CardHeader>

      <CardContent className="p-0">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="sticky top-0 bg-[#16161D] border-b border-[#2B2B37]">
              <tr>
                <th className="text-left p-4">
                  <SortButton field="ticker">Symbol</SortButton>
                </th>
                <th className="text-right p-4">
                  <SortButton field="spotPrice">Spot Price</SortButton>
                </th>
                <th className="text-right p-4">
                  <SortButton field="change">Change</SortButton>
                </th>
                <th className="text-right p-4">
                  <SortButton field="volume">Volume</SortButton>
                </th>
                <th className="text-right p-4">
                  <SortButton field="putCallRatio">P/C Ratio</SortButton>
                </th>
                <th className="text-right p-4">
                  <SortButton field="impliedVol">IV</SortButton>
                </th>
                <th className="text-right p-4">
                  <SortButton field="gammaLevel">Gamma</SortButton>
                </th>
                <th className="text-center p-4">
                  <SortButton field="maxPainStrike">Key Levels</SortButton>
                </th>
                <th className="text-center p-4">Status</th>
              </tr>
            </thead>
            <tbody>
              {filteredData.map((row, index) => (
                <tr
                  key={row.ticker}
                  className={cn(
                    "border-b border-[#2B2B37] hover:bg-[#16161D]/50 transition-all duration-150 cursor-pointer",
                    "h-14", // 56px row height as specified
                  )}
                  style={{
                    backgroundColor: index % 2 === 0 ? "#0E0E12" : "#16161D",
                  }}
                >
                  {/* Symbol Column with IV Severity Chip */}
                  <td className="p-4">
                    <div className="flex items-center space-x-3">
                      <span className="font-bold text-white text-lg font-mono">{row.ticker}</span>
                      <Badge
                        className={cn(
                          "text-xs font-semibold px-2 py-0.5 h-5",
                          getIVSeverityChip(row.ivSeverity).className,
                        )}
                      >
                        {getIVSeverityChip(row.ivSeverity).label}
                      </Badge>
                    </div>
                  </td>

                  {/* Spot Price with Bold Numeric Font */}
                  <td className="p-4 text-right">
                    <div className="font-bold text-white text-lg font-mono">
                      ${row.spotPrice.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </div>
                  </td>

                  {/* Change with Animated Arrows */}
                  <td className="p-4 text-right">
                    <div className="flex items-center justify-end space-x-2">
                      {row.change > 0 ? (
                        <TrendingUp className="h-4 w-4 text-[#2EF4A6] animate-pulse" />
                      ) : (
                        <TrendingDown className="h-4 w-4 text-[#FF5C5C] animate-pulse" />
                      )}
                      <div className="text-right">
                        <div
                          className={cn(
                            "font-semibold font-mono",
                            row.change > 0 ? "text-[#2EF4A6]" : "text-[#FF5C5C]",
                          )}
                        >
                          {row.change > 0 ? "+" : ""}
                          {row.change.toFixed(2)}
                        </div>
                        <div
                          className={cn(
                            "text-sm font-mono",
                            row.change > 0 ? "text-[#2EF4A6]/70" : "text-[#FF5C5C]/70",
                          )}
                        >
                          {row.changePercent > 0 ? "+" : ""}
                          {row.changePercent.toFixed(2)}%
                        </div>
                      </div>
                    </div>
                  </td>

                  {/* Volume */}
                  <td className="p-4 text-right">
                    <div className="text-white font-medium font-mono">{(row.volume / 1000000).toFixed(1)}M</div>
                    <div className="text-xs text-white/50 font-mono">
                      OI: {(row.openInterest / 1000000).toFixed(1)}M
                    </div>
                  </td>

                  {/* P/C Ratio */}
                  <td className="p-4 text-right">
                    <div
                      className={cn(
                        "font-semibold font-mono",
                        row.putCallRatio > 1.1
                          ? "text-[#FF5C5C]"
                          : row.putCallRatio < 0.9
                            ? "text-[#2EF4A6]"
                            : "text-[#F2C94C]",
                      )}
                    >
                      {row.putCallRatio.toFixed(2)}
                    </div>
                  </td>

                  {/* IV with Color Gradient */}
                  <td
                    className="p-4 text-right transition-all duration-150"
                    style={{ backgroundColor: getIVGradient(row.ivPercentile) }}
                  >
                    <div className="text-white font-semibold font-mono">{row.impliedVol.toFixed(1)}%</div>
                    <div className="text-xs text-white/70 font-mono">{row.ivPercentile}th %ile</div>
                  </td>

                  {/* Gamma with Color Gradient */}
                  <td
                    className="p-4 text-right transition-all duration-150"
                    style={{ backgroundColor: getGammaGradient(row.gammaLevel) }}
                  >
                    <div className="flex items-center justify-end space-x-1">
                      <Zap className={cn("h-3 w-3", row.gammaLevel > 0 ? "text-[#2EF4A6]" : "text-[#FF5C5C]")} />
                      <span
                        className={cn(
                          "font-semibold font-mono",
                          row.gammaLevel > 0 ? "text-[#2EF4A6]" : "text-[#FF5C5C]",
                        )}
                      >
                        {row.gammaLevel > 0 ? "+" : ""}
                        {row.gammaLevel.toFixed(2)}
                      </span>
                    </div>
                  </td>

                  {/* Key Levels with Target Icon */}
                  <td className="p-4 text-center">
                    <div className="space-y-1">
                      <div className="flex items-center justify-center space-x-1">
                        <Target className="h-3 w-3 text-[#F2C94C]" />
                        <span className="text-[#F2C94C] font-medium text-sm font-mono">{row.maxPainStrike}</span>
                      </div>
                      <div className="text-xs text-white/50 font-mono">
                        S: {row.supportLevel.toLocaleString()} | R: {row.resistanceLevel.toLocaleString()}
                      </div>
                    </div>
                  </td>

                  {/* Status Capsule Pills */}
                  <td className="p-4 text-center">
                    <Badge className={cn("font-semibold text-xs px-3 py-1 h-6 uppercase", getStatusPill(row.status))}>
                      {row.status}
                    </Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {filteredData.length === 0 && (
          <div className="text-center py-12 text-white/50">No data available for selected filters</div>
        )}
      </CardContent>
    </Card>
  )
}
