"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { TrendingUp, TrendingDown, Target, Zap, AlertTriangle, Info } from "lucide-react"
import { useState } from "react"
import { useFilters } from "@/components/filters/page-filters"

// Generate realistic Max Pain and Gamma Wall data
const generateMaxPainGammaData = (spotPrice = 4967.23) => {
  const expiryDates = [
    { date: "2024-06-28", label: "Jun 28 (0DTE)", dte: 0, isToday: true },
    { date: "2024-07-05", label: "Jul 05 (1W)", dte: 7, isWeekly: true },
    { date: "2024-07-12", label: "Jul 12 (2W)", dte: 14, isWeekly: true },
    { date: "2024-07-19", label: "Jul 19 (Monthly)", dte: 21, isMonthly: true },
    { date: "2024-08-16", label: "Aug 16 (Monthly)", dte: 49, isMonthly: true },
    { date: "2024-09-20", label: "Sep 20 (Quarterly)", dte: 84, isQuarterly: true },
    { date: "2024-12-20", label: "Dec 20 (Quarterly)", dte: 175, isQuarterly: true },
  ]

  return expiryDates.map((expiry, index) => {
    // Time decay factor affects positioning
    const timeDecay = Math.exp(-expiry.dte / 30)
    const volatilityFactor = 1 + (expiry.dte / 100) * 0.5 // Longer expiries have more vol

    // Max Pain calculation (where most OI expires worthless)
    // Typically gravitates toward round numbers and current spot
    const roundNumbers = [4900, 4925, 4950, 4975, 5000, 5025, 5050, 5075, 5100]
    const maxPainBase = roundNumbers[Math.floor(Math.random() * roundNumbers.length)]
    const maxPainAdjustment = (Math.random() - 0.5) * 50 * (1 - timeDecay)
    const maxPainStrike = Math.round((maxPainBase + maxPainAdjustment) / 25) * 25

    // OI value at Max Pain (higher for longer expiries)
    const maxPainOI = (150 + Math.random() * 200) * (1 + expiry.dte / 50) * timeDecay

    // Gamma Wall calculation (where gamma exposure is highest)
    // Usually close to but not exactly at max pain
    const gammaWallOffset = (Math.random() - 0.5) * 100 * volatilityFactor
    const gammaWallStrike = Math.round((maxPainStrike + gammaWallOffset) / 25) * 25

    // Gamma exposure value (higher for shorter expiries near ATM)
    const distanceFromSpot = Math.abs(gammaWallStrike - spotPrice) / spotPrice
    const gammaValue = (20 + Math.random() * 30) * Math.exp(-distanceFromSpot * 8) * (1 + timeDecay * 2)

    // Calculate distances and percentages
    const distanceToMaxPain = ((maxPainStrike - spotPrice) / spotPrice) * 100
    const distanceToGammaWall = ((gammaWallStrike - spotPrice) / spotPrice) * 100

    // Risk metrics
    const pinRisk = Math.max(0, 100 - Math.abs(distanceToMaxPain) * 10) // Higher when closer to max pain
    const breakoutPotential = Math.abs(distanceToGammaWall) > 2 ? 70 + Math.random() * 30 : 30 + Math.random() * 40

    // Support/Resistance levels
    const supportLevel = Math.min(maxPainStrike, gammaWallStrike) - 25
    const resistanceLevel = Math.max(maxPainStrike, gammaWallStrike) + 25

    // Volume and flow metrics
    const totalVolume = Math.floor((50000 + Math.random() * 100000) * timeDecay * (1 + volatilityFactor))
    const callPutRatio = 0.7 + Math.random() * 0.8 // 0.7 to 1.5
    const premiumFlow = (totalVolume * (15 + Math.random() * 25)) / 1000000 // Convert to millions

    // Dealer positioning
    const dealerGammaLong = gammaValue > 15
    const dealerBias = distanceToMaxPain > 0 ? "Bearish" : "Bullish"

    return {
      expiry: expiry.date,
      label: expiry.label,
      dte: expiry.dte,
      isToday: expiry.isToday,
      isWeekly: expiry.isWeekly,
      isMonthly: expiry.isMonthly,
      isQuarterly: expiry.isQuarterly,
      maxPainStrike,
      maxPainOI: maxPainOI,
      gammaWallStrike,
      gammaValue,
      spotPrice,
      distanceToMaxPain,
      distanceToGammaWall,
      pinRisk,
      breakoutPotential,
      supportLevel,
      resistanceLevel,
      totalVolume,
      callPutRatio,
      premiumFlow,
      dealerGammaLong,
      dealerBias,
      // Additional metrics
      impliedMove: spotPrice * Math.sqrt(expiry.dte / 365) * 0.2, // Rough implied move
      gammaFlipLevel: gammaWallStrike + (Math.random() - 0.5) * 50,
      vannaExposure: (Math.random() - 0.5) * gammaValue * 0.6,
      charmDecay: -gammaValue * 0.3 * (expiry.dte / 30),
    }
  })
}

export function MaxPainGammaWallTable() {
  const { selectedTickers, selectedExpiry, contractType } = useFilters()
  const [sortBy, setSortBy] = useState<"dte" | "pinRisk" | "gammaValue" | "distanceToMaxPain">("dte")
  const [showDetails, setShowDetails] = useState<string | null>(null)

  const data = generateMaxPainGammaData()

  // Filter data based on selected expiry
  const filteredData =
    selectedExpiry === "all"
      ? data
      : data.filter((row) => row.expiry === selectedExpiry || (selectedExpiry === "0dte" && row.isToday))

  // Sort data
  const sortedData = [...filteredData].sort((a, b) => {
    switch (sortBy) {
      case "pinRisk":
        return b.pinRisk - a.pinRisk
      case "gammaValue":
        return b.gammaValue - a.gammaValue
      case "distanceToMaxPain":
        return Math.abs(a.distanceToMaxPain) - Math.abs(b.distanceToMaxPain)
      default:
        return a.dte - b.dte
    }
  })

  // Calculate summary metrics
  const avgPinRisk = filteredData.reduce((sum, row) => sum + row.pinRisk, 0) / filteredData.length
  const totalGammaExposure = filteredData.reduce((sum, row) => sum + row.gammaValue, 0)
  const nearestMaxPain = filteredData.reduce((nearest, row) =>
    Math.abs(row.distanceToMaxPain) < Math.abs(nearest.distanceToMaxPain) ? row : nearest,
  )
  const highestGamma = filteredData.reduce((highest, row) => (row.gammaValue > highest.gammaValue ? row : highest))

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <span>Max Pain & Gamma Wall Analysis</span>
          <div className="flex items-center space-x-2">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="bg-background border border-gray-600 rounded px-2 py-1 text-sm text-white"
            >
              <option value="dte">Sort by DTE</option>
              <option value="pinRisk">Sort by Pin Risk</option>
              <option value="gammaValue">Sort by Gamma</option>
              <option value="distanceToMaxPain">Sort by Distance</option>
            </select>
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
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 p-4 bg-muted/30 rounded-lg">
            <div className="text-center">
              <div className="text-2xl font-bold text-yellow-600">{nearestMaxPain.maxPainStrike}</div>
              <div className="text-sm text-gray-300">Nearest Max Pain</div>
              <div className="text-xs text-gray-400">{nearestMaxPain.distanceToMaxPain.toFixed(2)}% away</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-green-600">{highestGamma.gammaWallStrike}</div>
              <div className="text-sm text-gray-300">Highest Gamma Wall</div>
              <div className="text-xs text-gray-400">${highestGamma.gammaValue.toFixed(1)}M exposure</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-red-600">{avgPinRisk.toFixed(0)}%</div>
              <div className="text-sm text-gray-300">Avg Pin Risk</div>
              <div className="text-xs text-gray-400">Across all expiries</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-blue-600">${totalGammaExposure.toFixed(1)}M</div>
              <div className="text-sm text-gray-300">Total Gamma Exposure</div>
              <div className="text-xs text-gray-400">All expiries combined</div>
            </div>
          </div>

          {/* Main Table */}
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-600">
                  <th className="text-left p-2 text-gray-300 text-sm">Expiry</th>
                  <th className="text-right p-2 text-gray-300 text-sm">DTE</th>
                  <th className="text-right p-2 text-gray-300 text-sm">Max Pain</th>
                  <th className="text-right p-2 text-gray-300 text-sm">OI Value</th>
                  <th className="text-right p-2 text-gray-300 text-sm">Gamma Wall</th>
                  <th className="text-right p-2 text-gray-300 text-sm">Gamma Exp</th>
                  <th className="text-right p-2 text-gray-300 text-sm">Spot</th>
                  <th className="text-right p-2 text-gray-300 text-sm">Δ to MP</th>
                  <th className="text-right p-2 text-gray-300 text-sm">Δ to GW</th>
                  <th className="text-center p-2 text-gray-300 text-sm">Pin Risk</th>
                  <th className="text-center p-2 text-gray-300 text-sm">Actions</th>
                </tr>
              </thead>
              <tbody>
                {sortedData.map((row, index) => {
                  const isHighRisk = row.pinRisk > 70
                  const isNearMaxPain = Math.abs(row.distanceToMaxPain) < 1
                  const isNearGammaWall = Math.abs(row.distanceToGammaWall) < 1

                  return (
                    <tr
                      key={row.expiry}
                      className={`border-b border-gray-700 hover:bg-muted/50 transition-colors ${
                        isHighRisk ? "bg-red-500/5" : ""
                      } ${isNearMaxPain || isNearGammaWall ? "bg-yellow-500/5" : ""}`}
                    >
                      <td className="p-2">
                        <div className="flex items-center space-x-2">
                          <Badge
                            variant={
                              row.isToday
                                ? "destructive"
                                : row.isWeekly
                                  ? "secondary"
                                  : row.isMonthly
                                    ? "default"
                                    : "outline"
                            }
                            className="text-xs"
                          >
                            {row.isToday ? "0DTE" : row.isWeekly ? "Weekly" : row.isMonthly ? "Monthly" : "Quarterly"}
                          </Badge>
                          <span className="text-white text-sm">
                            {row.label.split(" ")[0]} {row.label.split(" ")[1]}
                          </span>
                        </div>
                      </td>
                      <td className="p-2 text-right text-white text-sm">{row.dte}</td>
                      <td className="p-2 text-right font-medium text-white text-sm">
                        {row.maxPainStrike}
                        {isNearMaxPain && <Target className="inline h-3 w-3 ml-1 text-yellow-400" />}
                      </td>
                      <td className="p-2 text-right text-white text-sm">${row.maxPainOI.toFixed(1)}M</td>
                      <td className="p-2 text-right font-medium text-white text-sm">
                        {row.gammaWallStrike}
                        {isNearGammaWall && <Zap className="inline h-3 w-3 ml-1 text-green-400" />}
                      </td>
                      <td className="p-2 text-right text-white text-sm">${row.gammaValue.toFixed(1)}M</td>
                      <td className="p-2 text-right text-white text-sm">{row.spotPrice.toFixed(2)}</td>
                      <td className="p-2 text-right">
                        <div className="flex items-center justify-end space-x-1">
                          {row.distanceToMaxPain > 0 ? (
                            <TrendingUp className="h-3 w-3 text-green-600" />
                          ) : (
                            <TrendingDown className="h-3 w-3 text-red-600" />
                          )}
                          <span className={`text-sm ${row.distanceToMaxPain > 0 ? "text-green-600" : "text-red-600"}`}>
                            {row.distanceToMaxPain > 0 ? "+" : ""}
                            {row.distanceToMaxPain.toFixed(2)}%
                          </span>
                        </div>
                      </td>
                      <td className="p-2 text-right">
                        <div className="flex items-center justify-end space-x-1">
                          {row.distanceToGammaWall > 0 ? (
                            <TrendingUp className="h-3 w-3 text-green-600" />
                          ) : (
                            <TrendingDown className="h-3 w-3 text-red-600" />
                          )}
                          <span
                            className={`text-sm ${row.distanceToGammaWall > 0 ? "text-green-600" : "text-red-600"}`}
                          >
                            {row.distanceToGammaWall > 0 ? "+" : ""}
                            {row.distanceToGammaWall.toFixed(2)}%
                          </span>
                        </div>
                      </td>
                      <td className="p-2 text-center">
                        <div className="flex items-center justify-center space-x-1">
                          {isHighRisk && <AlertTriangle className="h-3 w-3 text-red-400" />}
                          <span
                            className={`text-sm font-medium ${
                              row.pinRisk > 70
                                ? "text-red-400"
                                : row.pinRisk > 50
                                  ? "text-yellow-400"
                                  : "text-green-400"
                            }`}
                          >
                            {row.pinRisk.toFixed(0)}%
                          </span>
                        </div>
                      </td>
                      <td className="p-2 text-center">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setShowDetails(showDetails === row.expiry ? null : row.expiry)}
                          className="h-6 px-2 text-xs"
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

          {/* Detailed View */}
          {showDetails && (
            <Card className="mt-4">
              <CardHeader>
                <CardTitle className="text-base">
                  Detailed Analysis: {sortedData.find((row) => row.expiry === showDetails)?.label}
                </CardTitle>
              </CardHeader>
              <CardContent>
                {(() => {
                  const detail = sortedData.find((row) => row.expiry === showDetails)
                  if (!detail) return null

                  return (
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                      {/* Key Levels */}
                      <div className="space-y-3">
                        <h4 className="font-medium text-white">Key Levels</h4>
                        <div className="space-y-2 text-sm">
                          <div className="flex justify-between">
                            <span className="text-gray-300">Max Pain:</span>
                            <span className="font-medium text-yellow-400">{detail.maxPainStrike}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-gray-300">Gamma Wall:</span>
                            <span className="font-medium text-green-400">{detail.gammaWallStrike}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-gray-300">Support:</span>
                            <span className="font-medium text-blue-400">{detail.supportLevel}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-gray-300">Resistance:</span>
                            <span className="font-medium text-red-400">{detail.resistanceLevel}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-gray-300">Gamma Flip:</span>
                            <span className="font-medium text-purple-400">{detail.gammaFlipLevel.toFixed(0)}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-gray-300">Implied Move:</span>
                            <span className="font-medium text-white">±{detail.impliedMove.toFixed(0)} pts</span>
                          </div>
                        </div>
                      </div>

                      {/* Risk Metrics */}
                      <div className="space-y-3">
                        <h4 className="font-medium text-white">Risk Assessment</h4>
                        <div className="space-y-2 text-sm">
                          <div className="flex justify-between">
                            <span className="text-gray-300">Pin Risk:</span>
                            <span
                              className={`font-medium ${
                                detail.pinRisk > 70
                                  ? "text-red-400"
                                  : detail.pinRisk > 50
                                    ? "text-yellow-400"
                                    : "text-green-400"
                              }`}
                            >
                              {detail.pinRisk.toFixed(0)}%
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-gray-300">Breakout Potential:</span>
                            <span
                              className={`font-medium ${
                                detail.breakoutPotential > 70
                                  ? "text-green-400"
                                  : detail.breakoutPotential > 50
                                    ? "text-yellow-400"
                                    : "text-red-400"
                              }`}
                            >
                              {detail.breakoutPotential.toFixed(0)}%
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-gray-300">Dealer Gamma:</span>
                            <span
                              className={`font-medium ${detail.dealerGammaLong ? "text-green-400" : "text-red-400"}`}
                            >
                              {detail.dealerGammaLong ? "Long" : "Short"}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-gray-300">Dealer Bias:</span>
                            <span
                              className={`font-medium ${detail.dealerBias === "Bullish" ? "text-green-400" : "text-red-400"}`}
                            >
                              {detail.dealerBias}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-gray-300">Vanna Exposure:</span>
                            <span
                              className={`font-medium ${detail.vannaExposure >= 0 ? "text-green-400" : "text-red-400"}`}
                            >
                              ${detail.vannaExposure.toFixed(1)}M
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-gray-300">Charm Decay:</span>
                            <span className="font-medium text-red-400">${detail.charmDecay.toFixed(1)}M</span>
                          </div>
                        </div>
                      </div>

                      {/* Flow Metrics */}
                      <div className="space-y-3">
                        <h4 className="font-medium text-white">Flow & Volume</h4>
                        <div className="space-y-2 text-sm">
                          <div className="flex justify-between">
                            <span className="text-gray-300">Total Volume:</span>
                            <span className="font-medium text-white">{detail.totalVolume.toLocaleString()}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-gray-300">Call/Put Ratio:</span>
                            <span
                              className={`font-medium ${
                                detail.callPutRatio > 1.2
                                  ? "text-green-400"
                                  : detail.callPutRatio < 0.8
                                    ? "text-red-400"
                                    : "text-white"
                              }`}
                            >
                              {detail.callPutRatio.toFixed(2)}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-gray-300">Premium Flow:</span>
                            <span className="font-medium text-blue-400">${detail.premiumFlow.toFixed(1)}M</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-gray-300">OI at Max Pain:</span>
                            <span className="font-medium text-yellow-400">${detail.maxPainOI.toFixed(1)}M</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-gray-300">Days to Expiry:</span>
                            <span className="font-medium text-white">{detail.dte}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-gray-300">Time Decay Rate:</span>
                            <span className="font-medium text-red-400">
                              {detail.dte === 0
                                ? "Extreme"
                                : detail.dte < 7
                                  ? "High"
                                  : detail.dte < 30
                                    ? "Medium"
                                    : "Low"}
                            </span>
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
              <strong>Max Pain & Gamma Wall Analysis:</strong> This table shows critical price levels where options
              positioning creates maximum impact on underlying price movement.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <strong>Key Concepts:</strong>
                <ul className="list-disc list-inside mt-1 space-y-1">
                  <li>
                    <span className="text-yellow-400">Max Pain:</span> Price where most options expire worthless
                  </li>
                  <li>
                    <span className="text-green-400">Gamma Wall:</span> Strike with highest gamma exposure
                  </li>
                  <li>
                    <span className="text-red-400">Pin Risk:</span> Probability of price gravitating to key level
                  </li>
                  <li>
                    <span className="text-blue-400">Dealer Bias:</span> Market maker directional positioning
                  </li>
                </ul>
              </div>
              <div>
                <strong>Visual Indicators:</strong>
                <ul className="list-disc list-inside mt-1 space-y-1">
                  <li>
                    <span className="text-yellow-400">🎯 Target icon:</span> Near max pain level
                  </li>
                  <li>
                    <span className="text-green-400">⚡ Lightning icon:</span> Near gamma wall
                  </li>
                  <li>
                    <span className="text-red-400">⚠️ Warning icon:</span> High pin risk (&gt;70%)
                  </li>
                  <li>
                    <span className="text-red-400">Red row tint:</span> Extreme risk concentration
                  </li>
                  <li>
                    <span className="text-yellow-400">Yellow row tint:</span> Near critical levels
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
