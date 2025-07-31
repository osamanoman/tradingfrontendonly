"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Slider } from "@/components/ui/slider"
import { Switch } from "@/components/ui/switch"
import { Label } from "@/components/ui/label"
import { useFilters } from "@/components/filters/page-filters"
import {
  RefreshCw,
  Download,
  Maximize2,
  Info,
  AlertTriangle,
  ChevronRight,
  Zap,
  TrendingUp,
  TrendingDown,
} from "lucide-react"

// Mock data for the heatmap
const generateMockData = (selectedExpiry: string) => {
  const strikes = []
  const baseStrike = 4800
  const strikeCount = 21 // 10 above, 10 below current price

  for (let i = 0; i < strikeCount; i++) {
    const strike = baseStrike - 100 + i * 10
    const isATM = Math.abs(strike - baseStrike) < 5

    strikes.push({
      strike,
      gamma: {
        calls: Math.random() * (isATM ? 2 : 0.5) * (Math.random() > 0.5 ? 1 : -1),
        puts: Math.random() * (isATM ? 2 : 0.5) * (Math.random() > 0.5 ? 1 : -1),
        net: 0, // Will calculate below
      },
      vanna: {
        calls: Math.random() * (isATM ? 1.5 : 0.3) * (Math.random() > 0.5 ? 1 : -1),
        puts: Math.random() * (isATM ? 1.5 : 0.3) * (Math.random() > 0.5 ? 1 : -1),
        net: 0, // Will calculate below
      },
      oi: {
        calls: Math.floor(Math.random() * 5000) + 100,
        puts: Math.floor(Math.random() * 5000) + 100,
        net: 0, // Will calculate below
      },
      isATM,
      riskLevel: isATM ? "high" : Math.random() > 0.7 ? "medium" : "low",
    })
  }

  // Calculate net values
  strikes.forEach((strike) => {
    strike.gamma.net = strike.gamma.calls + strike.gamma.puts
    strike.vanna.net = strike.vanna.calls + strike.vanna.puts
    strike.oi.net = strike.oi.calls - strike.oi.puts
  })

  return {
    expiry: selectedExpiry,
    lastUpdated: new Date().toLocaleTimeString(),
    strikes,
  }
}

// Available expiry dates
const expiryOptions = [
  { value: "0dte", label: "0DTE (Today)" },
  { value: "2024-06-28", label: "Jun 28, 2024" },
  { value: "2024-07-05", label: "Jul 05, 2024" },
  { value: "2024-07-19", label: "Jul 19, 2024" },
  { value: "2024-08-16", label: "Aug 16, 2024" },
]

// Color scale function for heatmap cells
const getColorForValue = (value: number, metric: string, isNegative = false) => {
  // Different scales for different metrics
  const maxValues = {
    gamma: 2,
    vanna: 1.5,
    oi: 5000,
  }

  const maxValue = maxValues[metric as keyof typeof maxValues] || 1
  const intensity = Math.min(Math.abs(value) / maxValue, 1)

  if (metric === "oi") {
    // OI uses green for calls, red for puts
    if (isNegative) {
      return `rgba(239, 68, 68, ${intensity * 0.7})`
    } else {
      return `rgba(34, 197, 94, ${intensity * 0.7})`
    }
  } else {
    // Gamma and Vanna use blue for positive, red for negative
    if (value < 0) {
      return `rgba(239, 68, 68, ${intensity * 0.7})`
    } else {
      return `rgba(59, 130, 246, ${intensity * 0.7})`
    }
  }
}

export function StrikeLevelExpiryHeatmap() {
  const { selectedExpiry: globalExpiry } = useFilters()
  const [selectedExpiry, setSelectedExpiry] = useState(globalExpiry)
  const [activeMetric, setActiveMetric] = useState("gamma")
  const [showCalls, setShowCalls] = useState(true)
  const [showPuts, setShowPuts] = useState(true)
  const [showNet, setShowNet] = useState(true)
  const [zoomLevel, setZoomLevel] = useState([50])
  const [isLoading, setIsLoading] = useState(false)
  const [data, setData] = useState<any>(null)

  // Update local expiry when global expiry changes
  useEffect(() => {
    setSelectedExpiry(globalExpiry)
  }, [globalExpiry])

  // Load data when expiry changes
  useEffect(() => {
    const loadData = async () => {
      setIsLoading(true)

      // Simulate API delay
      await new Promise((resolve) => setTimeout(resolve, 800))

      // Generate mock data
      const newData = generateMockData(selectedExpiry)
      setData(newData)

      setIsLoading(false)
    }

    loadData()
  }, [selectedExpiry])

  // Handle refresh button
  const handleRefresh = async () => {
    setIsLoading(true)

    // Simulate API delay
    await new Promise((resolve) => setTimeout(resolve, 800))

    // Generate new mock data
    const newData = generateMockData(selectedExpiry)
    setData(newData)

    setIsLoading(false)
  }

  // Handle expiry change
  const handleExpiryChange = (value: string) => {
    setSelectedExpiry(value)
  }

  // Calculate zoom range
  const getZoomedStrikes = () => {
    if (!data || !data.strikes) return []

    const totalStrikes = data.strikes.length
    const zoomPercentage = zoomLevel[0] / 100
    const visibleCount = Math.max(5, Math.floor(totalStrikes * zoomPercentage))
    const atmIndex = data.strikes.findIndex((s: any) => s.isATM)

    const startIndex = Math.max(0, Math.floor(atmIndex - visibleCount / 2))
    const endIndex = Math.min(totalStrikes, Math.floor(atmIndex + visibleCount / 2))

    return data.strikes.slice(startIndex, endIndex)
  }

  // Get summary statistics
  const getSummaryStats = () => {
    if (!data || !data.strikes) return null

    const strikes = data.strikes
    const atmStrike = strikes.find((s: any) => s.isATM)
    const highRiskCount = strikes.filter((s: any) => s.riskLevel === "high").length

    let totalGamma = 0
    let totalVanna = 0
    let totalOI = 0

    strikes.forEach((strike: any) => {
      totalGamma += strike.gamma.net
      totalVanna += strike.vanna.net
      totalOI += strike.oi.net
    })

    return {
      atmStrike: atmStrike?.strike || "N/A",
      highRiskCount,
      totalGamma: totalGamma.toFixed(2),
      totalVanna: totalVanna.toFixed(2),
      totalOI,
      netDirection: totalGamma > 0 ? "positive" : "negative",
    }
  }

  const summaryStats = getSummaryStats()
  const zoomedStrikes = getZoomedStrikes()

  return (
    <Card className="w-full">
      <CardHeader className="pb-2">
        <div className="flex justify-between items-center">
          <div>
            <CardTitle>Risk by Strike for Selected Expiry</CardTitle>
            <CardDescription>
              Heatmap showing gamma, vanna, and OI exposure by strike for a specific expiration date
            </CardDescription>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={handleRefresh} disabled={isLoading}>
              <RefreshCw className={`h-4 w-4 mr-1 ${isLoading ? "animate-spin" : ""}`} />
              {isLoading ? "Loading..." : "Refresh"}
            </Button>
            <Button variant="outline" size="sm">
              <Download className="h-4 w-4 mr-1" />
              Export
            </Button>
            <Button variant="outline" size="sm">
              <Maximize2 className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {/* Controls Section */}
        <div className="flex flex-col md:flex-row justify-between gap-4 mb-4">
          <div className="flex flex-col sm:flex-row gap-2 items-start sm:items-center">
            <div className="flex items-center gap-2">
              <Label htmlFor="expiry-select">Expiry:</Label>
              <Select value={selectedExpiry} onValueChange={handleExpiryChange}>
                <SelectTrigger id="expiry-select" className="w-[180px]">
                  <SelectValue placeholder="Select expiry" />
                </SelectTrigger>
                <SelectContent>
                  {expiryOptions.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex items-center gap-2 ml-0 sm:ml-4">
              <Label>Zoom:</Label>
              <Slider
                className="w-[100px]"
                value={zoomLevel}
                onValueChange={setZoomLevel}
                min={20}
                max={100}
                step={10}
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-2 items-center">
            <div className="flex items-center gap-1">
              <Switch id="show-calls" checked={showCalls} onCheckedChange={setShowCalls} />
              <Label htmlFor="show-calls" className="text-xs">
                Calls
              </Label>
            </div>
            <div className="flex items-center gap-1">
              <Switch id="show-puts" checked={showPuts} onCheckedChange={setShowPuts} />
              <Label htmlFor="show-puts" className="text-xs">
                Puts
              </Label>
            </div>
            <div className="flex items-center gap-1">
              <Switch id="show-net" checked={showNet} onCheckedChange={setShowNet} />
              <Label htmlFor="show-net" className="text-xs">
                Net
              </Label>
            </div>
          </div>
        </div>

        {/* Metric Tabs */}
        <Tabs value={activeMetric} onValueChange={setActiveMetric} className="mb-4">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="gamma">Gamma Exposure</TabsTrigger>
            <TabsTrigger value="vanna">Vanna Exposure</TabsTrigger>
            <TabsTrigger value="oi">Open Interest</TabsTrigger>
          </TabsList>
        </Tabs>

        {/* Data Source Notice */}
        <div className="flex items-center gap-2 text-xs text-muted-foreground mb-4">
          <Info className="h-3 w-3" />
          <span>Data delayed by 15 minutes. Last updated: {data?.lastUpdated || "Loading..."}</span>
          <AlertTriangle className="h-3 w-3 ml-2" />
          <span>Limited to 20 strikes due to data source constraints.</span>
        </div>

        {/* Heatmap */}
        <div className="overflow-x-auto">
          <div className="min-w-[600px]">
            {isLoading ? (
              <div className="h-[400px] flex items-center justify-center">
                <div className="flex flex-col items-center">
                  <RefreshCw className="h-8 w-8 animate-spin text-muted-foreground mb-2" />
                  <p className="text-sm text-muted-foreground">Loading exposure data...</p>
                </div>
              </div>
            ) : (
              <>
                {/* Header Row */}
                <div className="grid grid-cols-4 gap-2 mb-2 font-medium text-sm">
                  <div>Strike</div>
                  {showCalls && <div className="text-center">Calls</div>}
                  {showPuts && <div className="text-center">Puts</div>}
                  {showNet && <div className="text-center">Net</div>}
                </div>

                {/* Data Rows */}
                <div className="space-y-1">
                  {zoomedStrikes.map((strike: any, index: number) => (
                    <div
                      key={index}
                      className={`grid grid-cols-4 gap-2 py-1 px-2 rounded-md ${
                        strike.isATM ? "bg-muted/30 border border-primary/20" : ""
                      }`}
                    >
                      <div className="flex items-center">
                        <span className="font-mono">{strike.strike}</span>
                        {strike.isATM && (
                          <Badge variant="outline" className="ml-2 text-xs">
                            ATM
                          </Badge>
                        )}
                        {strike.riskLevel === "high" && (
                          <Badge variant="destructive" className="ml-1 text-xs">
                            High Risk
                          </Badge>
                        )}
                      </div>

                      {showCalls && (
                        <div
                          className="text-center p-2 rounded-md font-mono"
                          style={{
                            backgroundColor: getColorForValue(
                              strike[activeMetric].calls,
                              activeMetric,
                              activeMetric === "oi" ? false : strike[activeMetric].calls < 0,
                            ),
                          }}
                        >
                          {activeMetric === "oi"
                            ? strike[activeMetric].calls.toLocaleString()
                            : strike[activeMetric].calls.toFixed(2)}
                        </div>
                      )}

                      {showPuts && (
                        <div
                          className="text-center p-2 rounded-md font-mono"
                          style={{
                            backgroundColor: getColorForValue(
                              strike[activeMetric].puts,
                              activeMetric,
                              activeMetric === "oi" ? true : strike[activeMetric].puts < 0,
                            ),
                          }}
                        >
                          {activeMetric === "oi"
                            ? strike[activeMetric].puts.toLocaleString()
                            : strike[activeMetric].puts.toFixed(2)}
                        </div>
                      )}

                      {showNet && (
                        <div
                          className="text-center p-2 rounded-md font-mono"
                          style={{
                            backgroundColor: getColorForValue(
                              strike[activeMetric].net,
                              activeMetric,
                              strike[activeMetric].net < 0,
                            ),
                          }}
                        >
                          {activeMetric === "oi"
                            ? strike[activeMetric].net.toLocaleString()
                            : strike[activeMetric].net.toFixed(2)}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>

        {/* Summary Section */}
        {!isLoading && summaryStats && (
          <div className="mt-6 border-t pt-4">
            <h4 className="font-medium mb-2 flex items-center">
              <Zap className="h-4 w-4 mr-1 text-yellow-500" />
              Risk Summary for {expiryOptions.find((e) => e.value === selectedExpiry)?.label}
            </h4>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-muted/20 p-3 rounded-lg">
                <div className="text-sm text-muted-foreground mb-1">Key Metrics</div>
                <div className="space-y-1">
                  <div className="flex justify-between">
                    <span className="text-xs">ATM Strike:</span>
                    <span className="font-mono text-xs">{summaryStats.atmStrike}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-xs">High Risk Strikes:</span>
                    <span className="font-mono text-xs">{summaryStats.highRiskCount}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-xs">Net Direction:</span>
                    <span className="flex items-center text-xs">
                      {summaryStats.netDirection === "positive" ? (
                        <>
                          <TrendingUp className="h-3 w-3 mr-1 text-green-500" />
                          <span className="text-green-500">Positive Gamma</span>
                        </>
                      ) : (
                        <>
                          <TrendingDown className="h-3 w-3 mr-1 text-red-500" />
                          <span className="text-red-500">Negative Gamma</span>
                        </>
                      )}
                    </span>
                  </div>
                </div>
              </div>

              <div className="bg-muted/20 p-3 rounded-lg">
                <div className="text-sm text-muted-foreground mb-1">Total Exposure</div>
                <div className="space-y-1">
                  <div className="flex justify-between">
                    <span className="text-xs">Net Gamma:</span>
                    <span
                      className={`font-mono text-xs ${
                        Number(summaryStats.totalGamma) > 0 ? "text-blue-500" : "text-red-500"
                      }`}
                    >
                      {summaryStats.totalGamma}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-xs">Net Vanna:</span>
                    <span
                      className={`font-mono text-xs ${
                        Number(summaryStats.totalVanna) > 0 ? "text-blue-500" : "text-red-500"
                      }`}
                    >
                      {summaryStats.totalVanna}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-xs">Net OI:</span>
                    <span
                      className={`font-mono text-xs ${summaryStats.totalOI > 0 ? "text-green-500" : "text-red-500"}`}
                    >
                      {summaryStats.totalOI.toLocaleString()}
                    </span>
                  </div>
                </div>
              </div>

              <div className="bg-muted/20 p-3 rounded-lg">
                <div className="text-sm text-muted-foreground mb-1">Trading Implications</div>
                <div className="space-y-1 text-xs">
                  {summaryStats.netDirection === "positive" ? (
                    <div className="flex items-start">
                      <ChevronRight className="h-3 w-3 mt-0.5 text-green-500 shrink-0" />
                      <span>Market stabilizing force, reduced volatility expected</span>
                    </div>
                  ) : (
                    <div className="flex items-start">
                      <ChevronRight className="h-3 w-3 mt-0.5 text-red-500 shrink-0" />
                      <span>Potential volatility amplification, hedging may accelerate moves</span>
                    </div>
                  )}

                  {summaryStats.highRiskCount > 3 ? (
                    <div className="flex items-start">
                      <ChevronRight className="h-3 w-3 mt-0.5 text-yellow-500 shrink-0" />
                      <span>Multiple high-risk strikes may create price magnets</span>
                    </div>
                  ) : (
                    <div className="flex items-start">
                      <ChevronRight className="h-3 w-3 mt-0.5 text-blue-500 shrink-0" />
                      <span>Limited strike concentration, smoother price action likely</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
