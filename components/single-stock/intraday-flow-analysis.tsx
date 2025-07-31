"use client"

import { useState, useMemo } from "react"
import dynamic from "next/dynamic"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { TrendingUp, RefreshCw, Download, Maximize2, Eye, EyeOff, Activity, BarChart3, AlertCircle } from "lucide-react"
import { useFilters } from "@/components/filters/page-filters"

// Dynamically import Plotly to avoid SSR issues
const Plot = dynamic(() => import("react-plotly.js"), { ssr: false })

interface FlowData {
  time: string
  timestamp: Date
  call_volume: number
  put_volume: number
  total_volume: number
  call_put_ratio: number
  net_premium_flow: number
  unusual_activity: boolean
  spot_price: number
  iv_rank: number
}

// Generate realistic intraday flow data
const generateFlowData = (ticker: string): FlowData[] => {
  const data: FlowData[] = []
  const startTime = new Date()
  startTime.setHours(9, 30, 0, 0)

  let spotPrice = ticker === "SPY" ? 420 : ticker === "QQQ" ? 350 : 285
  let cumulativeCallVolume = 0
  let cumulativePutVolume = 0

  // Generate 5-minute intervals from 9:30 AM to 4:00 PM EST (78 intervals)
  for (let i = 0; i < 78; i++) {
    const currentTime = new Date(startTime.getTime() + i * 5 * 60 * 1000)
    const timeString = currentTime.toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    })

    // Simulate realistic volume patterns
    const hourOfDay = currentTime.getHours() + currentTime.getMinutes() / 60
    let volumeMultiplier = 1.0

    if (hourOfDay < 10.5)
      volumeMultiplier = 2.2 // Opening hour surge
    else if (hourOfDay < 11.5)
      volumeMultiplier = 1.4 // Post-open activity
    else if (hourOfDay > 12 && hourOfDay < 14)
      volumeMultiplier = 0.7 // Lunch lull
    else if (hourOfDay > 14.5 && hourOfDay < 15.5)
      volumeMultiplier = 1.6 // Afternoon pickup
    else if (hourOfDay > 15.5) volumeMultiplier = 2.8 // Closing hour surge

    // Add randomness and occasional spikes
    const randomFactor = 0.7 + Math.random() * 0.6
    const spikeChance = Math.random()
    const spikeFactor = spikeChance < 0.05 ? 2.5 + Math.random() * 2 : 1

    volumeMultiplier *= randomFactor * spikeFactor

    // Simulate spot price movement
    const priceChange = (Math.random() - 0.5) * 2
    spotPrice += priceChange

    // Generate volume data
    const baseCallVolume = Math.floor((8000 + Math.random() * 5000) * volumeMultiplier)
    const basePutVolume = Math.floor((6000 + Math.random() * 4000) * volumeMultiplier)

    // Add market sentiment bias
    const sentimentBias = Math.sin((i / 77) * Math.PI * 2) * 0.3
    const callMultiplier = 1 + sentimentBias + (Math.random() - 0.5) * 0.4
    const putMultiplier = 1 - sentimentBias + (Math.random() - 0.5) * 0.4

    const callVolume = Math.max(500, Math.floor(baseCallVolume * callMultiplier))
    const putVolume = Math.max(500, Math.floor(basePutVolume * putMultiplier))
    const totalVolume = callVolume + putVolume

    cumulativeCallVolume += callVolume
    cumulativePutVolume += putVolume

    // Calculate metrics
    const callPutRatio = callVolume / putVolume
    const avgPremium = 8 + Math.random() * 15
    const netPremiumFlow = ((callVolume - putVolume) * avgPremium) / 1000000 // Convert to millions

    // Detect unusual activity
    const avgVolume = data.length > 5 ? data.slice(-5).reduce((sum, d) => sum + d.total_volume, 0) / 5 : totalVolume
    const unusualActivity = totalVolume > avgVolume * 1.8 || spikeFactor > 2

    // IV rank simulation
    const ivRank = Math.max(0, Math.min(100, 50 + Math.sin(i / 10) * 20 + (Math.random() - 0.5) * 30))

    data.push({
      time: timeString,
      timestamp: currentTime,
      call_volume: callVolume,
      put_volume: putVolume,
      total_volume: totalVolume,
      call_put_ratio: callPutRatio,
      net_premium_flow: netPremiumFlow,
      unusual_activity: unusualActivity,
      spot_price: spotPrice,
      iv_rank: ivRank,
    })
  }

  return data
}

export function IntradayFlowAnalysis() {
  const { selectedTickers } = useFilters()
  const [selectedTicker, setSelectedTicker] = useState(selectedTickers[0] || "SPY")
  const [selectedMetric, setSelectedMetric] = useState("volume")
  const [showCalls, setShowCalls] = useState(true)
  const [showPuts, setShowPuts] = useState(true)
  const [showRatio, setShowRatio] = useState(true)
  const [isLoading, setIsLoading] = useState(false)

  const ticker = selectedTicker
  const flowData = useMemo(() => generateFlowData(ticker), [ticker])

  const handleRefresh = () => {
    setIsLoading(true)
    setTimeout(() => setIsLoading(false), 1500)
  }

  // Calculate key metrics
  const totalCallVolume = flowData.reduce((sum, d) => sum + d.call_volume, 0)
  const totalPutVolume = flowData.reduce((sum, d) => sum + d.put_volume, 0)
  const totalSessionVolume = totalCallVolume + totalPutVolume
  const sessionCallPutRatio = totalCallVolume / totalPutVolume
  const currentSpotPrice = flowData[flowData.length - 1]?.spot_price || 420
  const unusualActivityCount = flowData.filter((d) => d.unusual_activity).length
  const totalNetPremiumFlow = flowData.reduce((sum, d) => sum + d.net_premium_flow, 0)

  // Prepare Plotly data based on selected metric
  const plotData = []

  if (selectedMetric === "volume") {
    // Volume bars
    if (showCalls) {
      plotData.push({
        x: flowData.map((d) => d.time),
        y: flowData.map((d) => d.call_volume),
        type: "bar",
        name: "Call Volume",
        marker: { color: "#22c55e" },
        hoverinfo: "text",
        text: flowData.map(
          (d) =>
            `Time: ${d.time}<br>Call Volume: ${d.call_volume.toLocaleString()}<br>Spot: $${d.spot_price.toFixed(2)}`,
        ),
      })
    }

    if (showPuts) {
      plotData.push({
        x: flowData.map((d) => d.time),
        y: flowData.map((d) => d.put_volume),
        type: "bar",
        name: "Put Volume",
        marker: { color: "#ef4444" },
        hoverinfo: "text",
        text: flowData.map(
          (d) => `Time: ${d.time}<br>Put Volume: ${d.put_volume.toLocaleString()}<br>Spot: $${d.spot_price.toFixed(2)}`,
        ),
      })
    }

    if (showRatio) {
      plotData.push({
        x: flowData.map((d) => d.time),
        y: flowData.map((d) => d.call_put_ratio),
        type: "scatter",
        mode: "lines+markers",
        name: "Call/Put Ratio",
        yaxis: "y2",
        line: { color: "#3b82f6", width: 3 },
        marker: { size: 4 },
        hoverinfo: "text",
        text: flowData.map(
          (d) =>
            `Time: ${d.time}<br>C/P Ratio: ${d.call_put_ratio.toFixed(2)}<br>Total Volume: ${d.total_volume.toLocaleString()}`,
        ),
      })
    }
  } else if (selectedMetric === "premium") {
    // Premium flow
    plotData.push({
      x: flowData.map((d) => d.time),
      y: flowData.map((d) => d.net_premium_flow),
      type: "scatter",
      mode: "lines+markers",
      name: "Net Premium Flow",
      line: { color: "#8b5cf6", width: 3 },
      marker: { size: 6 },
      fill: "tozeroy",
      fillcolor: "rgba(139, 92, 246, 0.1)",
      hoverinfo: "text",
      text: flowData.map(
        (d) =>
          `Time: ${d.time}<br>Net Premium: $${d.net_premium_flow.toFixed(2)}M<br>C/P Ratio: ${d.call_put_ratio.toFixed(2)}`,
      ),
    })
  } else if (selectedMetric === "iv") {
    // IV Rank
    plotData.push({
      x: flowData.map((d) => d.time),
      y: flowData.map((d) => d.iv_rank),
      type: "scatter",
      mode: "lines+markers",
      name: "IV Rank",
      line: { color: "#f59e0b", width: 3 },
      marker: { size: 6 },
      hoverinfo: "text",
      text: flowData.map(
        (d) => `Time: ${d.time}<br>IV Rank: ${d.iv_rank.toFixed(1)}%<br>Spot: $${d.spot_price.toFixed(2)}`,
      ),
    })
  }

  // Add unusual activity markers
  const unusualPoints = flowData.filter((d) => d.unusual_activity)
  if (unusualPoints.length > 0) {
    plotData.push({
      x: unusualPoints.map((d) => d.time),
      y: unusualPoints.map((d) =>
        selectedMetric === "volume" ? d.total_volume : selectedMetric === "premium" ? d.net_premium_flow : d.iv_rank,
      ),
      type: "scatter",
      mode: "markers",
      name: "Unusual Activity",
      marker: {
        color: "#f59e0b",
        size: 12,
        symbol: "star",
        line: { color: "#000000", width: 1 },
      },
      hoverinfo: "text",
      text: unusualPoints.map(
        (d) =>
          `Time: ${d.time}<br>UNUSUAL ACTIVITY<br>Volume: ${d.total_volume.toLocaleString()}<br>C/P Ratio: ${d.call_put_ratio.toFixed(2)}`,
      ),
    })
  }

  const layout = {
    title: {
      text: `${ticker} Intraday Volume & Flow Patterns`,
      font: { size: 16, color: "#ffffff" },
    },
    xaxis: {
      title: "Time (5-min intervals)",
      color: "#9ca3af",
      gridcolor: "#374151",
      tickangle: -45,
    },
    yaxis: {
      title:
        selectedMetric === "volume"
          ? "Volume (Contracts)"
          : selectedMetric === "premium"
            ? "Net Premium Flow ($M)"
            : "IV Rank (%)",
      color: "#9ca3af",
      gridcolor: "#374151",
      side: "left",
    },
    yaxis2:
      selectedMetric === "volume" && showRatio
        ? {
            title: "Call/Put Ratio",
            color: "#3b82f6",
            overlaying: "y",
            side: "right",
            showgrid: false,
          }
        : undefined,
    barmode: selectedMetric === "volume" ? "group" : undefined,
    paper_bgcolor: "rgba(0,0,0,0)",
    plot_bgcolor: "#000000",
    font: { color: "#9ca3af" },
    legend: {
      orientation: "h",
      y: -0.3,
      x: 0.5,
      xanchor: "center",
      font: { color: "#9ca3af" },
    },
    hovermode: "x unified",
    hoverlabel: {
      bgcolor: "#1f2937",
      font: { color: "#ffffff", size: 12 },
      bordercolor: "#374151",
    },
    height: 500,
    margin: { t: 50, r: 50, b: 120, l: 80 },
  }

  const config = {
    responsive: true,
    displayModeBar: true,
    modeBarButtonsToRemove: ["pan2d", "lasso2d", "select2d"],
    toImageButtonOptions: {
      format: "png",
      filename: `${ticker}_intraday_flow_${selectedMetric}`,
      height: 500,
      width: 1000,
      scale: 1,
    },
  }

  return (
    <Card className="w-full bg-black border-gray-800">
      <CardHeader className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-blue-500" />
            <CardTitle className="text-white">Intraday Volume & Flow Patterns</CardTitle>
            <Badge variant="outline" className="text-xs border-gray-600 text-gray-400">
              Live Analysis
            </Badge>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={handleRefresh}
              disabled={isLoading}
              className="border-gray-600 text-gray-400 hover:text-white"
            >
              <RefreshCw className={`h-4 w-4 ${isLoading ? "animate-spin" : ""}`} />
            </Button>
            <Button variant="outline" size="sm" className="border-gray-600 text-gray-400 hover:text-white">
              <Download className="h-4 w-4" />
            </Button>
            <Button variant="outline" size="sm" className="border-gray-600 text-gray-400 hover:text-white">
              <Maximize2 className="h-4 w-4" />
            </Button>
          </div>
        </div>

        <div className="flex items-center gap-4 text-sm text-gray-500">
          <span>Real-time data</span>
          <span>•</span>
          <span>5-minute intervals</span>
          <span>•</span>
          <span>Last updated: {new Date().toLocaleTimeString()}</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-300">Metric</label>
            <Select value={selectedMetric} onValueChange={setSelectedMetric}>
              <SelectTrigger className="bg-gray-900 border-gray-700 text-white">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-gray-900 border-gray-700">
                <SelectItem value="volume">Volume Analysis</SelectItem>
                <SelectItem value="premium">Premium Flow</SelectItem>
                <SelectItem value="iv">IV Rank</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-300">Current Ticker</label>
            <Select
              value={ticker}
              onValueChange={(value) => {
                // Update local ticker selection
                setSelectedTicker(value)
              }}
            >
              <SelectTrigger className="bg-gray-900 border-gray-700 text-white">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-gray-900 border-gray-700">
                <SelectItem value="SPY">SPY - SPDR S&P 500</SelectItem>
                <SelectItem value="QQQ">QQQ - Invesco QQQ</SelectItem>
                <SelectItem value="IWM">IWM - iShares Russell 2000</SelectItem>
                <SelectItem value="AAPL">AAPL - Apple Inc.</SelectItem>
                <SelectItem value="MSFT">MSFT - Microsoft Corp.</SelectItem>
                <SelectItem value="NVDA">NVDA - NVIDIA Corp.</SelectItem>
                <SelectItem value="TSLA">TSLA - Tesla Inc.</SelectItem>
                <SelectItem value="AMZN">AMZN - Amazon.com Inc.</SelectItem>
                <SelectItem value="GOOGL">GOOGL - Alphabet Inc.</SelectItem>
                <SelectItem value="META">META - Meta Platforms</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-300">Display Options</label>
            <div className="flex items-center gap-2">
              {selectedMetric === "volume" && (
                <>
                  <Button
                    variant={showCalls ? "default" : "outline"}
                    size="sm"
                    onClick={() => setShowCalls(!showCalls)}
                    className={
                      showCalls ? "bg-green-600 hover:bg-green-700" : "border-gray-600 text-gray-400 hover:text-white"
                    }
                  >
                    {showCalls ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                    Calls
                  </Button>
                  <Button
                    variant={showPuts ? "destructive" : "outline"}
                    size="sm"
                    onClick={() => setShowPuts(!showPuts)}
                    className={
                      showPuts ? "bg-red-600 hover:bg-red-700" : "border-gray-600 text-gray-400 hover:text-white"
                    }
                  >
                    {showPuts ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                    Puts
                  </Button>
                  <Button
                    variant={showRatio ? "secondary" : "outline"}
                    size="sm"
                    onClick={() => setShowRatio(!showRatio)}
                    className={
                      showRatio ? "bg-blue-600 hover:bg-blue-700" : "border-gray-600 text-gray-400 hover:text-white"
                    }
                  >
                    {showRatio ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                    Ratio
                  </Button>
                </>
              )}
            </div>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-6">
        {/* Summary Dashboard */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="space-y-2">
            <div className="text-sm text-gray-500">Session Volume</div>
            <div className="text-2xl font-bold text-white">{totalSessionVolume.toLocaleString()}</div>
            <div className="text-sm text-gray-500">
              {totalCallVolume.toLocaleString()} calls + {totalPutVolume.toLocaleString()} puts
            </div>
          </div>
          <div className="space-y-2">
            <div className="text-sm text-gray-500">Call/Put Ratio</div>
            <div
              className={`text-2xl font-bold ${sessionCallPutRatio > 1.2 ? "text-green-500" : sessionCallPutRatio < 0.8 ? "text-red-500" : "text-amber-500"}`}
            >
              {sessionCallPutRatio.toFixed(2)}
            </div>
            <div className="text-sm text-gray-500">
              {sessionCallPutRatio > 1.2 ? "Bullish" : sessionCallPutRatio < 0.8 ? "Bearish" : "Neutral"}
            </div>
          </div>
          <div className="space-y-2">
            <div className="text-sm text-gray-500">Current Spot</div>
            <div className="text-2xl font-bold text-white">${currentSpotPrice.toFixed(2)}</div>
            <div className="text-sm text-gray-500">Live price</div>
          </div>
          <div className="space-y-2">
            <div className="text-sm text-gray-500">Unusual Activity</div>
            <div className="text-2xl font-bold text-amber-500">{unusualActivityCount}</div>
            <div className="text-sm text-gray-500">Events detected</div>
          </div>
        </div>

        {/* Plotly Chart */}
        <div className="relative">
          <div className="border border-gray-800 rounded-lg p-4 bg-black">
            <Plot data={plotData} layout={layout} config={config} className="w-full" />
          </div>
        </div>

        {/* Analysis Insights */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-4">
            <h4 className="font-semibold flex items-center gap-2 text-white">
              <Activity className="h-4 w-4 text-blue-500" />
              Flow Analysis
            </h4>
            <div className="space-y-3">
              <div className="flex items-center justify-between p-3 bg-gray-100 rounded-lg">
                <div>
                  <div className="font-medium text-gray-900">Net Premium Flow</div>
                  <div className="text-sm text-gray-600">Session total</div>
                </div>
                <div className="text-right">
                  <div className={`text-lg font-bold ${totalNetPremiumFlow > 0 ? "text-green-600" : "text-red-600"}`}>
                    {totalNetPremiumFlow > 0 ? "+" : ""}${totalNetPremiumFlow.toFixed(1)}M
                  </div>
                  <div className="text-sm text-gray-600">{totalNetPremiumFlow > 0 ? "Call bias" : "Put bias"}</div>
                </div>
              </div>

              <div className="flex items-center justify-between p-3 bg-gray-100 rounded-lg">
                <div>
                  <div className="font-medium text-gray-900">Volume Concentration</div>
                  <div className="text-sm text-gray-600">Peak activity periods</div>
                </div>
                <div className="text-right">
                  <div className="text-lg font-bold text-gray-900">
                    {Math.round((totalCallVolume + totalPutVolume) / flowData.length)}
                  </div>
                  <div className="text-sm text-gray-600">Avg per 5min</div>
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <h4 className="font-semibold flex items-center gap-2 text-white">
              <AlertCircle className="h-4 w-4 text-amber-500" />
              Market Activity
            </h4>
            <div className="space-y-3">
              {unusualActivityCount > 0 ? (
                flowData
                  .filter((d) => d.unusual_activity)
                  .slice(0, 3)
                  .map((activity, index) => (
                    <div key={index} className="flex items-center justify-between p-3 bg-gray-100 rounded-lg">
                      <div>
                        <div className="font-medium text-gray-900">{activity.time}</div>
                        <div className="text-sm text-gray-600">Unusual volume spike</div>
                      </div>
                      <div className="text-right">
                        <div className="text-lg font-bold text-amber-600">{activity.total_volume.toLocaleString()}</div>
                        <div className="text-sm text-gray-600">{activity.call_put_ratio.toFixed(2)} C/P</div>
                      </div>
                    </div>
                  ))
              ) : (
                <div className="text-center text-gray-500 py-4">No unusual activity detected</div>
              )}
            </div>
          </div>
        </div>

        {/* Market Intelligence */}
        <div className="bg-gray-100 rounded-lg p-6 space-y-4">
          <h4 className="font-semibold flex items-center gap-2 text-gray-900">
            <BarChart3 className="h-4 w-4 text-blue-500" />
            Market Intelligence
          </h4>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
            <div className="space-y-2">
              <div className="font-medium text-gray-900">Volume Pattern</div>
              <div className="text-gray-600">
                {unusualActivityCount > 5
                  ? "High activity session with multiple volume spikes"
                  : unusualActivityCount > 2
                    ? "Moderate activity with some notable volume"
                    : "Normal trading session with typical volume patterns"}
              </div>
            </div>
            <div className="space-y-2">
              <div className="font-medium text-gray-900">Sentiment Bias</div>
              <div className="text-gray-600">
                {sessionCallPutRatio > 1.3
                  ? "Strong bullish sentiment from call volume dominance"
                  : sessionCallPutRatio > 1.1
                    ? "Mild bullish bias in options flow"
                    : sessionCallPutRatio < 0.7
                      ? "Strong bearish sentiment from put volume dominance"
                      : sessionCallPutRatio < 0.9
                        ? "Mild bearish bias in options flow"
                        : "Balanced call/put activity suggesting neutral sentiment"}
              </div>
            </div>
            <div className="space-y-2">
              <div className="font-medium text-gray-900">Flow Implications</div>
              <div className="text-gray-600">
                {Math.abs(totalNetPremiumFlow) > 10
                  ? "Significant directional premium flow may impact underlying"
                  : Math.abs(totalNetPremiumFlow) > 5
                    ? "Moderate premium flow with potential price influence"
                    : "Balanced premium flow with minimal directional bias"}
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
