"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  BarChart3,
  TrendingUp,
  TrendingDown,
  RefreshCw,
  Download,
  Maximize2,
  Eye,
  EyeOff,
  Clock,
  Database,
  Info,
  AlertTriangle,
} from "lucide-react"
import { cn } from "@/lib/utils"

// Simplified mock data
const expiryData = [
  {
    expiry: "Jun 28",
    daysToExpiry: 0,
    gamma: 125.8,
    vanna: 45.2,
    oi: 2.85,
    callGamma: 89.3,
    putGamma: 36.5,
    callVanna: 12.8,
    putVanna: 32.4,
    callOI: 1.65,
    putOI: 1.2,
    risk: "high",
  },
  {
    expiry: "Jul 05",
    daysToExpiry: 7,
    gamma: 89.4,
    vanna: 28.7,
    oi: 1.95,
    callGamma: 62.1,
    putGamma: 27.3,
    callVanna: 8.9,
    putVanna: 19.8,
    callOI: 1.15,
    putOI: 0.8,
    risk: "medium",
  },
  {
    expiry: "Jul 19",
    daysToExpiry: 21,
    gamma: 156.7,
    vanna: 67.3,
    oi: 4.2,
    callGamma: 98.2,
    putGamma: 58.5,
    callVanna: 23.1,
    putVanna: 44.2,
    callOI: 2.45,
    putOI: 1.75,
    risk: "high",
  },
  {
    expiry: "Aug 16",
    daysToExpiry: 49,
    gamma: 78.9,
    vanna: 89.4,
    oi: 3.1,
    callGamma: 45.6,
    putGamma: 33.3,
    callVanna: 34.7,
    putVanna: 54.7,
    callOI: 1.8,
    putOI: 1.3,
    risk: "medium",
  },
  {
    expiry: "Sep 20",
    daysToExpiry: 84,
    gamma: 45.2,
    vanna: 123.8,
    oi: 2.8,
    callGamma: 28.9,
    putGamma: 16.3,
    callVanna: 45.2,
    putVanna: 78.6,
    callOI: 1.65,
    putOI: 1.15,
    risk: "low",
  },
]

export function ExpiryBarChart() {
  const [selectedMetric, setSelectedMetric] = useState<"gamma" | "vanna" | "oi">("gamma")
  const [showCalls, setShowCalls] = useState(true)
  const [showPuts, setShowPuts] = useState(true)
  const [isLoading, setIsLoading] = useState(false)

  const handleRefresh = async () => {
    setIsLoading(true)
    await new Promise((resolve) => setTimeout(resolve, 1000))
    setIsLoading(false)
  }

  const getMetricValue = (item: any, type: "call" | "put") => {
    const prefix = type === "call" ? "call" : "put"
    switch (selectedMetric) {
      case "gamma":
        return item[`${prefix}Gamma`]
      case "vanna":
        return item[`${prefix}Vanna`]
      case "oi":
        return item[`${prefix}OI`]
      default:
        return 0
    }
  }

  const getMaxValue = () => {
    const allValues = expiryData.flatMap((item) => [getMetricValue(item, "call"), getMetricValue(item, "put")])
    return Math.max(...allValues)
  }

  const getBarHeight = (value: number) => {
    const maxVal = getMaxValue()
    return Math.max((value / maxVal) * 100, 2)
  }

  const getRiskColor = (risk: string) => {
    switch (risk) {
      case "high":
        return "bg-red-500"
      case "medium":
        return "bg-yellow-500"
      case "low":
        return "bg-green-500"
      default:
        return "bg-gray-500"
    }
  }

  const formatValue = (value: number) => {
    if (selectedMetric === "oi") {
      return `${value.toFixed(1)}M`
    }
    return `${value.toFixed(1)}M`
  }

  const totalGamma = expiryData.reduce((sum, item) => sum + item.gamma, 0)
  const totalVanna = expiryData.reduce((sum, item) => sum + item.vanna, 0)
  const totalOI = expiryData.reduce((sum, item) => sum + item.oi, 0)

  return (
    <Card className="w-full">
      <CardHeader className="pb-4">
        <div className="flex items-center justify-between">
          <div className="space-y-1">
            <CardTitle className="flex items-center gap-2">
              <BarChart3 className="h-5 w-5" />
              Total Gamma, Vanna, OI by Expiry
            </CardTitle>
            <p className="text-sm text-muted-foreground">
              Exposure concentration and rolloff analysis across expiration dates
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={handleRefresh} disabled={isLoading}>
              <RefreshCw className={cn("h-4 w-4", isLoading && "animate-spin")} />
            </Button>
            <Button variant="outline" size="sm">
              <Download className="h-4 w-4" />
            </Button>
            <Button variant="outline" size="sm">
              <Maximize2 className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* Data Source Info */}
        <div className="flex items-center gap-4 text-xs text-muted-foreground bg-muted/30 p-2 rounded">
          <div className="flex items-center gap-1">
            <Database className="h-3 w-3" />
            <span>Data may be delayed up to 15 minutes</span>
          </div>
          <div className="flex items-center gap-1">
            <Clock className="h-3 w-3" />
            <span>Last updated: {new Date().toLocaleTimeString()}</span>
          </div>
          <div className="flex items-center gap-1">
            <Info className="h-3 w-3" />
            <span>Limited to next 5 expiries</span>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-6">
        {/* Summary Statistics */}
        <div className="grid grid-cols-3 gap-4">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 bg-blue-500 rounded-full"></div>
              <span className="text-sm font-medium">Total Gamma</span>
            </div>
            <div className="text-2xl font-bold">{totalGamma.toFixed(1)}M</div>
            <div className="flex items-center gap-1 text-xs text-muted-foreground">
              <TrendingUp className="h-3 w-3" />
              <span>+12.3% vs yesterday</span>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 bg-purple-500 rounded-full"></div>
              <span className="text-sm font-medium">Total Vanna</span>
            </div>
            <div className="text-2xl font-bold">{totalVanna.toFixed(1)}M</div>
            <div className="flex items-center gap-1 text-xs text-muted-foreground">
              <TrendingDown className="h-3 w-3" />
              <span>-5.7% vs yesterday</span>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 bg-orange-500 rounded-full"></div>
              <span className="text-sm font-medium">Total OI</span>
            </div>
            <div className="text-2xl font-bold">{totalOI.toFixed(1)}M</div>
            <div className="flex items-center gap-1 text-xs text-muted-foreground">
              <TrendingUp className="h-3 w-3" />
              <span>+8.9% vs yesterday</span>
            </div>
          </div>
        </div>

        {/* Controls */}
        <div className="flex flex-col lg:flex-row gap-4 items-start lg:items-center justify-between">
          <Tabs value={selectedMetric} onValueChange={(value: any) => setSelectedMetric(value)}>
            <TabsList>
              <TabsTrigger value="gamma">Gamma</TabsTrigger>
              <TabsTrigger value="vanna">Vanna</TabsTrigger>
              <TabsTrigger value="oi">Open Interest</TabsTrigger>
            </TabsList>
          </Tabs>

          <div className="flex items-center gap-2">
            <Button
              variant={showCalls ? "default" : "outline"}
              size="sm"
              onClick={() => setShowCalls(!showCalls)}
              className="h-8"
            >
              {showCalls ? <Eye className="h-3 w-3 mr-1" /> : <EyeOff className="h-3 w-3 mr-1" />}
              Calls
            </Button>
            <Button
              variant={showPuts ? "default" : "outline"}
              size="sm"
              onClick={() => setShowPuts(!showPuts)}
              className="h-8"
            >
              {showPuts ? <Eye className="h-3 w-3 mr-1" /> : <EyeOff className="h-3 w-3 mr-1" />}
              Puts
            </Button>
          </div>
        </div>

        {/* Chart Area */}
        <div className="space-y-4">
          <div className="h-80 bg-muted/20 rounded-lg p-4">
            <div className="flex items-end justify-between h-full gap-4">
              {expiryData.map((item, index) => (
                <div key={item.expiry} className="flex-1 flex flex-col items-center gap-2">
                  {/* Bars */}
                  <div className="flex items-end gap-1 h-48 w-full justify-center">
                    {showCalls && (
                      <div
                        className="bg-green-500 rounded-t w-6 transition-all duration-300 hover:bg-green-600"
                        style={{ height: `${getBarHeight(getMetricValue(item, "call"))}%` }}
                        title={`Calls: ${formatValue(getMetricValue(item, "call"))}`}
                      />
                    )}
                    {showPuts && (
                      <div
                        className="bg-red-500 rounded-t w-6 transition-all duration-300 hover:bg-red-600"
                        style={{ height: `${getBarHeight(getMetricValue(item, "put"))}%` }}
                        title={`Puts: ${formatValue(getMetricValue(item, "put"))}`}
                      />
                    )}
                  </div>

                  {/* Expiry Info */}
                  <div className="text-center space-y-1">
                    <div className="flex items-center justify-center">
                      <div className={cn("w-2 h-2 rounded-full", getRiskColor(item.risk))} />
                    </div>
                    <div className="text-xs font-medium">{item.expiry}</div>
                    <div className="text-xs text-muted-foreground">{item.daysToExpiry}DTE</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Legend */}
          <div className="flex items-center justify-center gap-6 text-sm">
            {showCalls && (
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 bg-green-500 rounded"></div>
                <span>Calls</span>
              </div>
            )}
            {showPuts && (
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 bg-red-500 rounded"></div>
                <span>Puts</span>
              </div>
            )}
            <div className="flex items-center gap-4 ml-4 text-xs text-muted-foreground">
              <div className="flex items-center gap-1">
                <div className="w-2 h-2 bg-red-500 rounded-full"></div>
                <span>High Risk</span>
              </div>
              <div className="flex items-center gap-1">
                <div className="w-2 h-2 bg-yellow-500 rounded-full"></div>
                <span>Medium Risk</span>
              </div>
              <div className="flex items-center gap-1">
                <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                <span>Low Risk</span>
              </div>
            </div>
          </div>
        </div>

        {/* Detailed Analysis */}
        <div className="space-y-4">
          <h4 className="font-semibold flex items-center gap-2">
            <AlertTriangle className="h-4 w-4" />
            Top Expiry Risks
          </h4>

          <div className="grid gap-3">
            {expiryData.slice(0, 3).map((item) => (
              <div key={item.expiry} className="flex items-center justify-between p-3 bg-muted/30 rounded-lg">
                <div className="flex items-center gap-3">
                  <div className={cn("w-3 h-3 rounded-full", getRiskColor(item.risk))} />
                  <div>
                    <div className="font-medium">{item.expiry}</div>
                    <div className="text-sm text-muted-foreground">{item.daysToExpiry} days to expiry</div>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-4 text-sm">
                  <div className="text-center">
                    <div className="font-medium">{item.gamma.toFixed(1)}M</div>
                    <div className="text-muted-foreground">Gamma</div>
                  </div>
                  <div className="text-center">
                    <div className="font-medium">{item.vanna.toFixed(1)}M</div>
                    <div className="text-muted-foreground">Vanna</div>
                  </div>
                  <div className="text-center">
                    <div className="font-medium">{item.oi.toFixed(1)}M</div>
                    <div className="text-muted-foreground">OI</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
