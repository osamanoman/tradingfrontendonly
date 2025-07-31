"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  TrendingUp,
  TrendingDown,
  ArrowUpDown,
  AlertCircle,
  Calendar,
  Download,
  Info,
  BarChart3,
  RefreshCw,
  Target,
} from "lucide-react"
import { useState } from "react"
import { useFilters } from "@/components/filters/page-filters"

// Generate realistic OI change data
const generateOIChangeData = (spotPrice = 4967.23) => {
  // Define expiry dates
  const expiryDates = [
    { date: "2024-06-28", label: "Jun 28", dte: 0, isToday: true },
    { date: "2024-07-05", label: "Jul 05", dte: 7, isWeekly: true },
    { date: "2024-07-12", label: "Jul 12", dte: 14, isWeekly: true },
    { date: "2024-07-19", label: "Jul 19", dte: 21, isMonthly: true },
    { date: "2024-08-16", label: "Aug 16", dte: 49, isMonthly: true },
    { date: "2024-09-20", label: "Sep 20", dte: 84, isQuarterly: true },
  ]

  // Generate strikes around spot price (±15%)
  const strikes = []
  const minStrike = Math.floor((spotPrice * 0.85) / 25) * 25
  const maxStrike = Math.ceil((spotPrice * 1.15) / 25) * 25

  for (let strike = minStrike; strike <= maxStrike; strike += 25) {
    strikes.push(strike)
  }

  // Generate OI change data
  const changes = []
  const now = new Date()

  // Create a mix of call and put options across different strikes and expiries
  for (let i = 0; i < 100; i++) {
    // Select random strike and expiry
    const strike = strikes[Math.floor(Math.random() * strikes.length)]
    const expiry = expiryDates[Math.floor(Math.random() * expiryDates.length)]
    const isCall = Math.random() > 0.45 // Slight call bias

    // Calculate moneyness
    const distanceToSpot = (strike - spotPrice) / spotPrice
    const moneyness = Math.abs(distanceToSpot)

    // Generate realistic OI values based on moneyness and time to expiry
    const atmFactor = Math.exp(-moneyness * 8) // Strong ATM concentration
    const timeFactor = Math.exp(-expiry.dte / 45) * (1 + expiry.dte / 100)
    const roundNumberBoost = strike % 100 === 0 ? 1.5 : strike % 50 === 0 ? 1.2 : 1.0
    const baseOI = Math.floor(5000 * atmFactor * timeFactor * roundNumberBoost * (0.7 + Math.random() * 0.6))

    // Generate OI change patterns
    const changeDirection = Math.random()
    let changePercent

    // Create some significant changes
    if (i < 10) {
      // 10% of changes are large
      changePercent = changeDirection > 0.5 ? 30 + Math.random() * 70 : -30 - Math.random() * 70
    } else if (i < 30) {
      // 20% of changes are medium
      changePercent = changeDirection > 0.5 ? 10 + Math.random() * 20 : -10 - Math.random() * 20
    } else {
      // 70% of changes are small
      changePercent = changeDirection > 0.5 ? Math.random() * 10 : -Math.random() * 10
    }

    // Calculate absolute change
    const changeValue = Math.floor((baseOI * changePercent) / 100)
    const previousOI = baseOI - changeValue
    const currentOI = baseOI

    // Generate volume data (typically related to OI change)
    const volumeBase = Math.abs(changeValue) * (0.5 + Math.random() * 1.5)
    const volume = Math.max(10, Math.floor(volumeBase))

    // Calculate implied volatility (IV)
    const baseIV = 0.2 + Math.random() * 0.3 // 20-50% base IV
    const ivChange = (Math.random() - 0.5) * 0.05 // ±5% IV change
    const previousIV = baseIV - ivChange
    const currentIV = baseIV

    // Calculate option price
    const timeValue = Math.max(0.1, expiry.dte / 365) * baseIV * spotPrice * 0.4
    const intrinsicValue = isCall ? Math.max(0, spotPrice - strike) : Math.max(0, strike - spotPrice)
    const optionPrice = (intrinsicValue + timeValue) / 10 // Scale down for realistic prices

    // Calculate notional value
    const notionalValue = currentOI * optionPrice * 100 // Standard 100 multiplier

    // Generate timestamp (within last 24 hours)
    const timestamp = new Date(now.getTime() - Math.random() * 24 * 60 * 60 * 1000)

    // Determine if this is an unusual change
    const isUnusual = Math.abs(changePercent) > 30 || Math.abs(changeValue) > 5000

    // Determine if this is a significant level
    const isSignificantLevel =
      strike === Math.round(spotPrice / 25) * 25 || // ATM
      strike === Math.round(spotPrice / 50) * 50 || // Nearest round number
      currentOI > 15000 // High OI

    // Calculate risk metrics
    const pinRisk =
      isSignificantLevel && Math.abs(changePercent) > 20
        ? "High"
        : isSignificantLevel || Math.abs(changePercent) > 20
          ? "Medium"
          : "Low"

    // Determine if this is a sweep (multiple exchanges in short time)
    const isSweep = Math.random() < 0.15 // 15% chance of sweep

    // Determine if this is a block trade
    const isBlock = !isSweep && Math.random() < 0.1 // 10% chance of block trade

    // Determine trade type
    let tradeType = "Standard"
    if (isSweep) tradeType = "Sweep"
    else if (isBlock) tradeType = "Block"
    else if (Math.random() < 0.1) tradeType = "Split"

    // Add to changes array
    changes.push({
      id: i + 1,
      strike,
      expiry: expiry.date,
      expiryLabel: expiry.label,
      dte: expiry.dte,
      type: isCall ? "Call" : "Put",
      currentOI,
      previousOI,
      change: changeValue,
      changePercent,
      volume,
      timestamp,
      timeString: timestamp.toLocaleTimeString(),
      dateString: timestamp.toLocaleDateString(),
      isUnusual,
      isSignificantLevel,
      pinRisk,
      tradeType,
      optionPrice,
      notionalValue,
      currentIV: currentIV * 100, // Convert to percentage
      previousIV: previousIV * 100,
      ivChange: (currentIV - previousIV) * 100,
      distanceFromSpot: distanceToSpot * 100, // Convert to percentage
      moneyness: moneyness * 100,
      spotPrice,
    })
  }

  // Calculate summary metrics
  const totalOIChange = changes.reduce((sum, change) => sum + change.change, 0)
  const totalCallOIChange = changes.filter((c) => c.type === "Call").reduce((sum, change) => sum + change.change, 0)
  const totalPutOIChange = changes.filter((c) => c.type === "Put").reduce((sum, change) => sum + change.change, 0)
  const largestIncrease = changes.reduce((max, change) => Math.max(max, change.change), 0)
  const largestDecrease = changes.reduce((min, change) => Math.min(min, change.change), 0)
  const unusualChangesCount = changes.filter((c) => c.isUnusual).length
  const callPutChangeRatio = totalPutOIChange !== 0 ? totalCallOIChange / totalPutOIChange : 0

  return {
    changes: changes.sort((a, b) => Math.abs(b.change) - Math.abs(a.change)), // Sort by absolute change magnitude
    totalOIChange,
    totalCallOIChange,
    totalPutOIChange,
    largestIncrease,
    largestDecrease,
    unusualChangesCount,
    callPutChangeRatio,
    spotPrice,
  }
}

export function OIChangeTable() {
  const { selectedTickers, selectedExpiry, contractType } = useFilters()
  const [data, setData] = useState(() => generateOIChangeData())
  const [sortBy, setSortBy] = useState<"change" | "changePercent" | "currentOI" | "timestamp">("change")
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("desc")
  const [filterType, setFilterType] = useState<"all" | "calls" | "puts">("all")
  const [filterUnusual, setFilterUnusual] = useState(false)
  const [filterSignificant, setFilterSignificant] = useState(false)
  const [searchTerm, setSearchTerm] = useState("")
  const [showDetails, setShowDetails] = useState<number | null>(null)
  const [timeRange, setTimeRange] = useState<"1h" | "4h" | "12h" | "24h">("24h")

  // Filter data based on selected filters
  const filteredData = data.changes.filter((row) => {
    // Filter by contract type
    if (filterType === "calls" && row.type !== "Call") return false
    if (filterType === "puts" && row.type !== "Put") return false

    // Filter by expiry
    if (selectedExpiry !== "all" && selectedExpiry !== "0dte") {
      if (row.expiry !== selectedExpiry) return false
    } else if (selectedExpiry === "0dte") {
      if (row.dte !== 0) return false
    }

    // Filter by unusual activity
    if (filterUnusual && !row.isUnusual) return false

    // Filter by significant levels
    if (filterSignificant && !row.isSignificantLevel) return false

    // Filter by time range
    const now = new Date()
    const hoursDiff = (now.getTime() - row.timestamp.getTime()) / (1000 * 60 * 60)
    if (timeRange === "1h" && hoursDiff > 1) return false
    if (timeRange === "4h" && hoursDiff > 4) return false
    if (timeRange === "12h" && hoursDiff > 12) return false

    // Filter by search term
    if (searchTerm) {
      const term = searchTerm.toLowerCase()
      return (
        row.strike.toString().includes(term) ||
        row.expiryLabel.toLowerCase().includes(term) ||
        row.type.toLowerCase().includes(term) ||
        row.tradeType.toLowerCase().includes(term)
      )
    }

    return true
  })

  // Sort data
  const sortedData = [...filteredData].sort((a, b) => {
    let comparison = 0
    switch (sortBy) {
      case "change":
        comparison = sortDirection === "desc" ? b.change - a.change : a.change - b.change
        break
      case "changePercent":
        comparison = sortDirection === "desc" ? b.changePercent - a.changePercent : a.changePercent - b.changePercent
        break
      case "currentOI":
        comparison = sortDirection === "desc" ? b.currentOI - a.currentOI : a.currentOI - b.currentOI
        break
      case "timestamp":
        comparison =
          sortDirection === "desc"
            ? b.timestamp.getTime() - a.timestamp.getTime()
            : a.timestamp.getTime() - b.timestamp.getTime()
        break
    }
    return comparison
  })

  // Calculate filtered summary metrics
  const filteredTotalOIChange = filteredData.reduce((sum, change) => sum + change.change, 0)
  const filteredCallOIChange = filteredData
    .filter((c) => c.type === "Call")
    .reduce((sum, change) => sum + change.change, 0)
  const filteredPutOIChange = filteredData
    .filter((c) => c.type === "Put")
    .reduce((sum, change) => sum + change.change, 0)
  const filteredUnusualCount = filteredData.filter((c) => c.isUnusual).length
  const filteredCallPutRatio = filteredPutOIChange !== 0 ? filteredCallOIChange / filteredPutOIChange : 0

  // Handle sort change
  const handleSort = (column: "change" | "changePercent" | "currentOI" | "timestamp") => {
    if (sortBy === column) {
      setSortDirection(sortDirection === "asc" ? "desc" : "asc")
    } else {
      setSortBy(column)
      setSortDirection("desc")
    }
  }

  // Refresh data
  const refreshData = () => {
    setData(generateOIChangeData())
    setShowDetails(null)
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <span>Open Interest Change Tracker</span>
          <div className="flex items-center space-x-2">
            <Button variant="outline" size="sm" onClick={refreshData}>
              <RefreshCw className="h-3 w-3 mr-1" />
              Refresh
            </Button>
            <Button variant="outline" size="sm">
              <Download className="h-3 w-3 mr-1" />
              Export
            </Button>
            <Button variant="outline" size="sm">
              <BarChart3 className="h-3 w-3 mr-1" />
              Chart
            </Button>
          </div>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {/* Current Filter Display */}
          <div className="text-sm text-muted-foreground">
            Showing: {selectedTickers.join(", ")} • {selectedExpiry === "all" ? "All Expiries" : selectedExpiry} •{" "}
            {contractType}
          </div>

          {/* Summary Metrics */}
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4 p-4 bg-muted/30 rounded-lg">
            <div className="text-center">
              <div className={`text-xl font-bold ${filteredTotalOIChange >= 0 ? "text-green-600" : "text-red-600"}`}>
                {filteredTotalOIChange >= 0 ? "+" : ""}
                {filteredTotalOIChange.toLocaleString()}
              </div>
              <div className="text-xs text-gray-300">Net OI Change</div>
            </div>
            <div className="text-center">
              <div className={`text-xl font-bold ${filteredCallOIChange >= 0 ? "text-green-600" : "text-red-600"}`}>
                {filteredCallOIChange >= 0 ? "+" : ""}
                {filteredCallOIChange.toLocaleString()}
              </div>
              <div className="text-xs text-gray-300">Call OI Change</div>
            </div>
            <div className="text-center">
              <div className={`text-xl font-bold ${filteredPutOIChange >= 0 ? "text-green-600" : "text-red-600"}`}>
                {filteredPutOIChange >= 0 ? "+" : ""}
                {filteredPutOIChange.toLocaleString()}
              </div>
              <div className="text-xs text-gray-300">Put OI Change</div>
            </div>
            <div className="text-center">
              <div className="text-xl font-bold text-yellow-600">{filteredUnusualCount}</div>
              <div className="text-xs text-gray-300">Unusual Changes</div>
            </div>
            <div className="text-center">
              <div
                className={`text-xl font-bold ${filteredCallPutRatio > 1 ? "text-green-600" : filteredCallPutRatio < 1 ? "text-red-600" : "text-white"}`}
              >
                {filteredCallPutRatio.toFixed(2)}
              </div>
              <div className="text-xs text-gray-300">C/P Change Ratio</div>
            </div>
          </div>

          {/* Filters */}
          <div className="flex flex-wrap items-center gap-3 p-3 bg-muted/20 rounded-lg">
            {/* Search */}
            <div className="flex-1 min-w-[200px]">
              <Input
                placeholder="Search by strike, expiry..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="h-8"
              />
            </div>

            {/* Contract Type Filter */}
            <div className="flex items-center space-x-1">
              <Button
                variant={filterType === "all" ? "default" : "outline"}
                size="sm"
                onClick={() => setFilterType("all")}
                className="h-8 text-xs"
              >
                All
              </Button>
              <Button
                variant={filterType === "calls" ? "default" : "outline"}
                size="sm"
                onClick={() => setFilterType("calls")}
                className="h-8 text-xs"
              >
                Calls
              </Button>
              <Button
                variant={filterType === "puts" ? "default" : "outline"}
                size="sm"
                onClick={() => setFilterType("puts")}
                className="h-8 text-xs"
              >
                Puts
              </Button>
            </div>

            {/* Time Range Filter */}
            <div className="flex items-center space-x-1">
              <Calendar className="h-3 w-3 text-gray-400 mr-1" />
              <Button
                variant={timeRange === "1h" ? "default" : "outline"}
                size="sm"
                onClick={() => setTimeRange("1h")}
                className="h-8 text-xs"
              >
                1H
              </Button>
              <Button
                variant={timeRange === "4h" ? "default" : "outline"}
                size="sm"
                onClick={() => setTimeRange("4h")}
                className="h-8 text-xs"
              >
                4H
              </Button>
              <Button
                variant={timeRange === "12h" ? "default" : "outline"}
                size="sm"
                onClick={() => setTimeRange("12h")}
                className="h-8 text-xs"
              >
                12H
              </Button>
              <Button
                variant={timeRange === "24h" ? "default" : "outline"}
                size="sm"
                onClick={() => setTimeRange("24h")}
                className="h-8 text-xs"
              >
                24H
              </Button>
            </div>

            {/* Toggle Filters */}
            <div className="flex items-center space-x-1">
              <Button
                variant={filterUnusual ? "default" : "outline"}
                size="sm"
                onClick={() => setFilterUnusual(!filterUnusual)}
                className="h-8 text-xs"
              >
                <AlertCircle className="h-3 w-3 mr-1" />
                Unusual Only
              </Button>
              <Button
                variant={filterSignificant ? "default" : "outline"}
                size="sm"
                onClick={() => setFilterSignificant(!filterSignificant)}
                className="h-8 text-xs"
              >
                <Target className="h-3 w-3 mr-1" />
                Key Levels
              </Button>
            </div>
          </div>

          {/* Table */}
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-600">
                  <th className="text-left p-2 text-gray-300 text-sm">Strike</th>
                  <th className="text-left p-2 text-gray-300 text-sm">Expiry</th>
                  <th className="text-left p-2 text-gray-300 text-sm">Type</th>
                  <th className="text-right p-2 text-gray-300 text-sm">
                    <div className="flex items-center justify-end">
                      <span>Current OI</span>
                      <ArrowUpDown className="h-3 w-3 ml-1 cursor-pointer" onClick={() => handleSort("currentOI")} />
                    </div>
                  </th>
                  <th className="text-right p-2 text-gray-300 text-sm">Previous OI</th>
                  <th className="text-right p-2 text-gray-300 text-sm">
                    <div className="flex items-center justify-end">
                      <span>OI Change</span>
                      <ArrowUpDown className="h-3 w-3 ml-1 cursor-pointer" onClick={() => handleSort("change")} />
                    </div>
                  </th>
                  <th className="text-right p-2 text-gray-300 text-sm">
                    <div className="flex items-center justify-end">
                      <span>% Change</span>
                      <ArrowUpDown
                        className="h-3 w-3 ml-1 cursor-pointer"
                        onClick={() => handleSort("changePercent")}
                      />
                    </div>
                  </th>
                  <th className="text-right p-2 text-gray-300 text-sm">Volume</th>
                  <th className="text-left p-2 text-gray-300 text-sm">
                    <div className="flex items-center">
                      <span>Time</span>
                      <ArrowUpDown className="h-3 w-3 ml-1 cursor-pointer" onClick={() => handleSort("timestamp")} />
                    </div>
                  </th>
                  <th className="text-center p-2 text-gray-300 text-sm">Details</th>
                </tr>
              </thead>
              <tbody>
                {sortedData.slice(0, 50).map((row) => {
                  const isUnusual = row.isUnusual
                  const isSignificant = row.isSignificantLevel
                  const isLargeChange = Math.abs(row.changePercent) > 20

                  return (
                    <tr
                      key={row.id}
                      className={`border-b border-gray-700 hover:bg-muted/50 transition-colors ${
                        isUnusual ? "bg-yellow-500/5" : ""
                      } ${isSignificant ? "bg-blue-500/5" : ""}`}
                    >
                      <td className="p-2 font-medium text-white text-sm">
                        {row.strike}
                        {Math.abs(row.distanceFromSpot) < 1 && (
                          <Badge variant="outline" className="ml-1 text-xs">
                            ATM
                          </Badge>
                        )}
                      </td>
                      <td className="p-2 text-sm">
                        <Badge
                          variant={
                            row.dte === 0
                              ? "destructive"
                              : row.dte <= 14
                                ? "secondary"
                                : row.dte <= 49
                                  ? "default"
                                  : "outline"
                          }
                          className="text-xs"
                        >
                          {row.expiryLabel}
                        </Badge>
                      </td>
                      <td className="p-2">
                        <div className="flex items-center">
                          {row.type === "Call" ? (
                            <TrendingUp className="h-3 w-3 text-green-600 mr-1" />
                          ) : (
                            <TrendingDown className="h-3 w-3 text-red-600 mr-1" />
                          )}
                          <span className={`text-xs ${row.type === "Call" ? "text-green-600" : "text-red-600"}`}>
                            {row.type}
                          </span>
                        </div>
                      </td>
                      <td className="p-2 text-right text-white text-sm">{row.currentOI.toLocaleString()}</td>
                      <td className="p-2 text-right text-gray-400 text-sm">{row.previousOI.toLocaleString()}</td>
                      <td className="p-2 text-right">
                        <div className="flex items-center justify-end space-x-1">
                          {row.change > 0 ? (
                            <TrendingUp className="h-3 w-3 text-green-600" />
                          ) : (
                            <TrendingDown className="h-3 w-3 text-red-600" />
                          )}
                          <span className={`text-sm ${row.change > 0 ? "text-green-600" : "text-red-600"}`}>
                            {row.change > 0 ? "+" : ""}
                            {row.change.toLocaleString()}
                          </span>
                          {isLargeChange && <AlertCircle className="h-3 w-3 text-yellow-500 ml-1" />}
                        </div>
                      </td>
                      <td className="p-2 text-right">
                        <span className={`text-sm ${row.changePercent > 0 ? "text-green-600" : "text-red-600"}`}>
                          {row.changePercent > 0 ? "+" : ""}
                          {row.changePercent.toFixed(1)}%
                        </span>
                      </td>
                      <td className="p-2 text-right text-white text-sm">{row.volume.toLocaleString()}</td>
                      <td className="p-2 text-xs text-gray-300">{row.timeString}</td>
                      <td className="p-2 text-center">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setShowDetails(showDetails === row.id ? null : row.id)}
                          className="h-6 w-6 p-0"
                        >
                          <Info className="h-3 w-3" />
                        </Button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          {/* No Results Message */}
          {sortedData.length === 0 && (
            <div className="text-center py-8 text-gray-400">
              No OI changes match your current filters. Try adjusting your search criteria.
            </div>
          )}

          {/* Detailed View */}
          {showDetails && (
            <Card className="mt-4">
              <CardHeader>
                <CardTitle className="text-base">Detailed OI Change Analysis</CardTitle>
              </CardHeader>
              <CardContent>
                {(() => {
                  const detail = sortedData.find((row) => row.id === showDetails)
                  if (!detail) return null

                  return (
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                      {/* Position Details */}
                      <div className="space-y-3">
                        <h4 className="font-medium text-white">Position Details</h4>
                        <div className="space-y-2 text-sm">
                          <div className="flex justify-between">
                            <span className="text-gray-300">Strike:</span>
                            <span className="font-medium text-white">{detail.strike}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-gray-300">Expiry:</span>
                            <span className="font-medium text-white">{detail.expiryLabel}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-gray-300">Type:</span>
                            <span className={detail.type === "Call" ? "text-green-400" : "text-red-400"}>
                              {detail.type}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-gray-300">Distance from Spot:</span>
                            <span className="font-medium text-white">{detail.distanceFromSpot.toFixed(2)}%</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-gray-300">Moneyness:</span>
                            <span className="font-medium text-white">{detail.moneyness.toFixed(2)}%</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-gray-300">Days to Expiry:</span>
                            <span className="font-medium text-white">{detail.dte}</span>
                          </div>
                        </div>
                      </div>

                      {/* Change Analysis */}
                      <div className="space-y-3">
                        <h4 className="font-medium text-white">Change Analysis</h4>
                        <div className="space-y-2 text-sm">
                          <div className="flex justify-between">
                            <span className="text-gray-300">Current OI:</span>
                            <span className="font-medium text-white">{detail.currentOI.toLocaleString()}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-gray-300">Previous OI:</span>
                            <span className="font-medium text-gray-400">{detail.previousOI.toLocaleString()}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-gray-300">Absolute Change:</span>
                            <span className={`font-medium ${detail.change >= 0 ? "text-green-400" : "text-red-400"}`}>
                              {detail.change >= 0 ? "+" : ""}
                              {detail.change.toLocaleString()}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-gray-300">Percent Change:</span>
                            <span
                              className={`font-medium ${detail.changePercent >= 0 ? "text-green-400" : "text-red-400"}`}
                            >
                              {detail.changePercent >= 0 ? "+" : ""}
                              {detail.changePercent.toFixed(2)}%
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-gray-300">Volume:</span>
                            <span className="font-medium text-white">{detail.volume.toLocaleString()}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-gray-300">Volume/OI Ratio:</span>
                            <span className="font-medium text-white">
                              {(detail.volume / detail.currentOI).toFixed(2)}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Market Context */}
                      <div className="space-y-3">
                        <h4 className="font-medium text-white">Market Context</h4>
                        <div className="space-y-2 text-sm">
                          <div className="flex justify-between">
                            <span className="text-gray-300">Trade Type:</span>
                            <Badge
                              variant={
                                detail.tradeType === "Sweep"
                                  ? "destructive"
                                  : detail.tradeType === "Block"
                                    ? "secondary"
                                    : "outline"
                              }
                            >
                              {detail.tradeType}
                            </Badge>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-gray-300">Option Price:</span>
                            <span className="font-medium text-white">${detail.optionPrice.toFixed(2)}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-gray-300">Notional Value:</span>
                            <span className="font-medium text-white">
                              ${(detail.notionalValue / 1000000).toFixed(2)}M
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-gray-300">Current IV:</span>
                            <span className="font-medium text-white">{detail.currentIV.toFixed(1)}%</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-gray-300">IV Change:</span>
                            <span className={`font-medium ${detail.ivChange >= 0 ? "text-green-400" : "text-red-400"}`}>
                              {detail.ivChange >= 0 ? "+" : ""}
                              {detail.ivChange.toFixed(1)}%
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-gray-300">Pin Risk:</span>
                            <Badge
                              variant={
                                detail.pinRisk === "High"
                                  ? "destructive"
                                  : detail.pinRisk === "Medium"
                                    ? "default"
                                    : "outline"
                              }
                            >
                              {detail.pinRisk}
                            </Badge>
                          </div>
                        </div>
                      </div>
                    </div>
                  )
                })()}
              </CardContent>
            </Card>
          )}

          {/* Legend and Interpretation */}
          <div className="text-sm text-gray-300 space-y-2">
            <p>
              <strong>OI Change Tracker Analysis:</strong> This table tracks significant changes in open interest across
              strikes and expirations, helping identify institutional positioning and potential market-moving activity.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <strong>Key Indicators:</strong>
                <ul className="list-disc list-inside mt-1 space-y-1">
                  <li>
                    <span className="text-green-400">Green values:</span> OI increases (new positions)
                  </li>
                  <li>
                    <span className="text-red-400">Red values:</span> OI decreases (closed positions)
                  </li>
                  <li>
                    <span className="text-yellow-400">⚠️ Alert icon:</span> Unusually large OI change
                  </li>
                  <li>
                    <span className="text-yellow-400">Yellow highlight:</span> Unusual activity
                  </li>
                  <li>
                    <span className="text-blue-400">Blue highlight:</span> Significant price level
                  </li>
                </ul>
              </div>
              <div>
                <strong>Trading Applications:</strong>
                <ul className="list-disc list-inside mt-1 space-y-1">
                  <li>Large OI increases = new positioning/conviction</li>
                  <li>Large OI decreases = position unwinding/profit taking</li>
                  <li>High volume/OI ratio = active trading/liquidity</li>
                  <li>Unusual sweeps = aggressive institutional activity</li>
                  <li>ATM concentration = potential pin risk</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
