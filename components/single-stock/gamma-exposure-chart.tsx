"use client"

import { useState, useMemo } from "react"
import dynamic from "next/dynamic"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { BarChart3, RefreshCw, Download, Maximize2, Eye, EyeOff, AlertTriangle, Target, Zap } from "lucide-react"

// Dynamically import Plotly to avoid SSR issues
const Plot = dynamic(() => import("react-plotly.js"), { ssr: false })

interface GammaData {
  strike_price: number
  call_gamma_exposure: number
  put_gamma_exposure: number
  net_gamma_exposure: number
  spot_price: number
  expiration_date: string
  ticker: string
  max_gamma_strike?: boolean
  gamma_flip?: boolean
  proximity_alert?: boolean
}

// Generate realistic gamma exposure data
const generateGammaData = (ticker: string, expiry: string): GammaData[] => {
  const spotPrice = ticker === "SPY" ? 420 : ticker === "QQQ" ? 350 : 285
  const strikes = []

  for (let i = spotPrice - 60; i <= spotPrice + 60; i += 5) {
    const distanceFromSpot = Math.abs(i - spotPrice)
    const atm = distanceFromSpot <= 2.5

    // Generate realistic gamma exposure patterns
    const callGamma = atm
      ? Math.random() * 2500000 + 1500000 // $1.5M - $4M for ATM
      : Math.max(0, (3000000 - distanceFromSpot * 45000) * (0.3 + Math.random() * 0.7))

    const putGamma = atm
      ? -(Math.random() * 2000000 + 1200000) // -$1.2M - -$3.2M for ATM
      : -Math.max(0, (2500000 - distanceFromSpot * 40000) * (0.25 + Math.random() * 0.75))

    const netGamma = callGamma + putGamma

    strikes.push({
      strike_price: i,
      call_gamma_exposure: Math.round(callGamma),
      put_gamma_exposure: Math.round(putGamma),
      net_gamma_exposure: Math.round(netGamma),
      spot_price: spotPrice,
      expiration_date: expiry,
      ticker: ticker,
      max_gamma_strike: false,
      gamma_flip: false,
      proximity_alert: distanceFromSpot <= 5 && Math.abs(netGamma) > 1000000,
    })
  }

  // Mark max gamma strike
  const maxGammaIndex = strikes.reduce(
    (maxIndex, current, index) =>
      Math.abs(current.net_gamma_exposure) > Math.abs(strikes[maxIndex].net_gamma_exposure) ? index : maxIndex,
    0,
  )
  strikes[maxGammaIndex].max_gamma_strike = true

  // Mark gamma flip points
  for (let i = 1; i < strikes.length; i++) {
    const prev = strikes[i - 1].net_gamma_exposure
    const curr = strikes[i].net_gamma_exposure
    if ((prev > 0 && curr < 0) || (prev < 0 && curr > 0)) {
      strikes[i].gamma_flip = true
    }
  }

  return strikes
}

export function GammaExposureChart() {
  const [selectedTicker, setSelectedTicker] = useState("SPY")
  const [selectedExpiry, setSelectedExpiry] = useState("2024-02-16")
  const [showCalls, setShowCalls] = useState(true)
  const [showPuts, setShowPuts] = useState(true)
  const [showNet, setShowNet] = useState(true)
  const [isLoading, setIsLoading] = useState(false)

  const gammaData = useMemo(() => generateGammaData(selectedTicker, selectedExpiry), [selectedTicker, selectedExpiry])

  const spotPrice = gammaData[0]?.spot_price || 420

  // Calculate key metrics
  const totalNetGamma = gammaData.reduce((sum, d) => sum + d.net_gamma_exposure, 0)
  const maxGammaStrike = gammaData.find((d) => d.max_gamma_strike)
  const gammaFlipStrikes = gammaData.filter((d) => d.gamma_flip)
  const proximityAlerts = gammaData.filter((d) => d.proximity_alert)

  const handleRefresh = () => {
    setIsLoading(true)
    setTimeout(() => setIsLoading(false), 1500)
  }

  // Prepare Plotly data
  const plotData = []

  // Call Gamma Bars
  if (showCalls) {
    plotData.push({
      x: gammaData.map((d) => d.strike_price),
      y: gammaData.map((d) => d.call_gamma_exposure / 1000000), // Convert to millions
      type: "bar",
      name: "Call Gamma",
      marker: { color: "#22c55e" },
      hoverinfo: "text",
      text: gammaData.map(
        (d) => `Strike: $${d.strike_price}<br>Call Gamma: $${(d.call_gamma_exposure / 1000000).toFixed(2)}M`,
      ),
    })
  }

  // Put Gamma Bars
  if (showPuts) {
    plotData.push({
      x: gammaData.map((d) => d.strike_price),
      y: gammaData.map((d) => d.put_gamma_exposure / 1000000), // Convert to millions
      type: "bar",
      name: "Put Gamma",
      marker: { color: "#ef4444" },
      hoverinfo: "text",
      text: gammaData.map(
        (d) => `Strike: $${d.strike_price}<br>Put Gamma: $${(d.put_gamma_exposure / 1000000).toFixed(2)}M`,
      ),
    })
  }

  // Net Gamma Line
  if (showNet) {
    plotData.push({
      x: gammaData.map((d) => d.strike_price),
      y: gammaData.map((d) => d.net_gamma_exposure / 1000000), // Convert to millions
      type: "scatter",
      mode: "lines+markers",
      name: "Net Gamma",
      line: { color: "#3b82f6", width: 3 },
      marker: { size: 6 },
      hoverinfo: "text",
      text: gammaData.map(
        (d) => `Strike: $${d.strike_price}<br>Net Gamma: $${(d.net_gamma_exposure / 1000000).toFixed(2)}M`,
      ),
    })
  }

  // Spot Price Vertical Line
  const spotLine = {
    x: [spotPrice, spotPrice],
    y: [-10, 10], // Adjust based on data range
    type: "scatter",
    mode: "lines",
    name: "Spot Price",
    line: { color: "#f59e0b", width: 3, dash: "dash" },
    showlegend: true,
    hoverinfo: "text",
    text: [`Spot Price: $${spotPrice}`, `Spot Price: $${spotPrice}`],
  }
  plotData.push(spotLine)

  const layout = {
    title: {
      text: `${selectedTicker} Gamma Exposure by Strike`,
      font: { size: 16, color: "#ffffff" },
    },
    xaxis: {
      title: "Strike Price ($)",
      color: "#9ca3af",
      gridcolor: "#374151",
      tickformat: "$,.0f",
    },
    yaxis: {
      title: "Gamma Exposure ($ Millions)",
      color: "#9ca3af",
      gridcolor: "#374151",
      tickformat: "$,.1f",
      zeroline: true,
      zerolinecolor: "#6b7280",
      zerolinewidth: 2,
    },
    paper_bgcolor: "rgba(0,0,0,0)",
    plot_bgcolor: "#000000",
    font: { color: "#9ca3af" },
    legend: {
      orientation: "h",
      y: -0.2,
      x: 0.5,
      xanchor: "center",
      font: { color: "#9ca3af" },
    },
    hovermode: "closest",
    hoverlabel: {
      bgcolor: "#1f2937",
      font: { color: "#ffffff", size: 12 },
      bordercolor: "#374151",
    },
    bargap: 0.1,
    height: 500,
    margin: { t: 50, r: 50, b: 100, l: 80 },
  }

  const config = {
    responsive: true,
    displayModeBar: true,
    modeBarButtonsToRemove: ["pan2d", "lasso2d", "select2d"],
    toImageButtonOptions: {
      format: "png",
      filename: `${selectedTicker}_gamma_exposure_${selectedExpiry}`,
      height: 500,
      width: 1000,
      scale: 1,
    },
  }

  const getSentimentColor = (netGamma: number) => {
    if (netGamma > 1000000) return "text-green-500"
    if (netGamma < -1000000) return "text-red-500"
    return "text-amber-500"
  }

  const getSentimentBadge = (netGamma: number) => {
    if (netGamma > 1000000) return { label: "Bullish Gamma", color: "bg-green-100 text-green-800" }
    if (netGamma < -1000000) return { label: "Bearish Gamma", color: "bg-red-100 text-red-800" }
    return { label: "Neutral Gamma", color: "bg-amber-100 text-amber-800" }
  }

  return (
    <Card className="w-full bg-black border-gray-800">
      <CardHeader className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <BarChart3 className="h-5 w-5 text-blue-500" />
            <CardTitle className="text-white">Gamma Exposure by Strike</CardTitle>
            <Badge variant="outline" className="text-xs border-gray-600 text-gray-400">
              Real-time Analysis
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
          <span>Data delayed 15 minutes</span>
          <span>•</span>
          <span>Polygon Options API</span>
          <span>•</span>
          <span>Last updated: 2:45 PM ET</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-300">Ticker</label>
            <Select value={selectedTicker} onValueChange={setSelectedTicker}>
              <SelectTrigger className="bg-gray-900 border-gray-700 text-white">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-gray-900 border-gray-700">
                <SelectItem value="SPY">SPY - S&P 500 ETF</SelectItem>
                <SelectItem value="QQQ">QQQ - Nasdaq 100 ETF</SelectItem>
                <SelectItem value="IWM">IWM - Russell 2000 ETF</SelectItem>
                <SelectItem value="SPX">SPX - S&P 500 Index</SelectItem>
                <SelectItem value="NDX">NDX - Nasdaq 100 Index</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-300">Expiration</label>
            <Select value={selectedExpiry} onValueChange={setSelectedExpiry}>
              <SelectTrigger className="bg-gray-900 border-gray-700 text-white">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-gray-900 border-gray-700">
                <SelectItem value="2024-02-16">Feb 16, 2024 (This Week)</SelectItem>
                <SelectItem value="2024-02-23">Feb 23, 2024 (Next Week)</SelectItem>
                <SelectItem value="2024-03-15">Mar 15, 2024 (Monthly)</SelectItem>
                <SelectItem value="2024-06-21">Jun 21, 2024 (Quarterly)</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-300">Display Options</label>
            <div className="flex items-center gap-2">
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
                className={showPuts ? "bg-red-600 hover:bg-red-700" : "border-gray-600 text-gray-400 hover:text-white"}
              >
                {showPuts ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                Puts
              </Button>
              <Button
                variant={showNet ? "secondary" : "outline"}
                size="sm"
                onClick={() => setShowNet(!showNet)}
                className={showNet ? "bg-blue-600 hover:bg-blue-700" : "border-gray-600 text-gray-400 hover:text-white"}
              >
                {showNet ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                Net
              </Button>
            </div>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-6">
        {/* Summary Dashboard */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="space-y-2">
            <div className="text-sm text-gray-500">Total Net Gamma</div>
            <div className={`text-2xl font-bold ${getSentimentColor(totalNetGamma)}`}>
              {totalNetGamma > 0 ? "+" : ""}${(totalNetGamma / 1000000).toFixed(1)}M
            </div>
            <Badge className={getSentimentBadge(totalNetGamma).color}>{getSentimentBadge(totalNetGamma).label}</Badge>
          </div>
          <div className="space-y-2">
            <div className="text-sm text-gray-500">Max Gamma Strike</div>
            <div className="text-2xl font-bold text-white">${maxGammaStrike?.strike_price}</div>
            <div className="text-sm text-gray-500">
              ${Math.abs(maxGammaStrike?.net_gamma_exposure || 0) / 1000000}M exposure
            </div>
          </div>
          <div className="space-y-2">
            <div className="text-sm text-gray-500">Gamma Flips</div>
            <div className="text-2xl font-bold text-white">{gammaFlipStrikes.length}</div>
            <div className="text-sm text-gray-500">Sign changes detected</div>
          </div>
          <div className="space-y-2">
            <div className="text-sm text-gray-500">Proximity Alerts</div>
            <div className="text-2xl font-bold text-amber-500">{proximityAlerts.length}</div>
            <div className="text-sm text-gray-500">Near spot price</div>
          </div>
        </div>

        {/* Plotly Chart */}
        <div className="relative">
          <div className="border border-gray-800 rounded-lg p-4 bg-black">
            <Plot data={plotData} layout={layout} config={config} className="w-full" />
          </div>
        </div>

        {/* Smart Insights */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-4">
            <h4 className="font-semibold flex items-center gap-2 text-white">
              <Target className="h-4 w-4 text-blue-500" />
              Key Gamma Insights
            </h4>
            <div className="space-y-3">
              {maxGammaStrike && (
                <div className="flex items-center justify-between p-3 bg-gray-100 rounded-lg">
                  <div>
                    <div className="font-medium text-gray-900">Max Gamma Strike</div>
                    <div className="text-sm text-gray-600">Highest absolute exposure</div>
                  </div>
                  <div className="text-right">
                    <div className="text-lg font-bold text-gray-900">${maxGammaStrike.strike_price}</div>
                    <div className="text-sm text-gray-600">
                      ${(Math.abs(maxGammaStrike.net_gamma_exposure) / 1000000).toFixed(1)}M
                    </div>
                  </div>
                </div>
              )}
              {gammaFlipStrikes.slice(0, 2).map((flip, index) => (
                <div key={index} className="flex items-center justify-between p-3 bg-gray-100 rounded-lg">
                  <div>
                    <div className="font-medium text-gray-900">Gamma Flip Point</div>
                    <div className="text-sm text-gray-600">Sign change detected</div>
                  </div>
                  <div className="text-right">
                    <div className="text-lg font-bold text-gray-900">${flip.strike_price}</div>
                    <div className="text-sm text-gray-600">${(flip.net_gamma_exposure / 1000000).toFixed(1)}M</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-4">
            <h4 className="font-semibold flex items-center gap-2 text-white">
              <AlertTriangle className="h-4 w-4 text-amber-500" />
              Proximity Alerts
            </h4>
            <div className="space-y-3">
              {proximityAlerts.slice(0, 3).map((alert, index) => (
                <div key={index} className="flex items-center justify-between p-3 bg-gray-100 rounded-lg">
                  <div>
                    <div className="font-medium text-gray-900">${alert.strike_price}</div>
                    <div className="text-sm text-gray-600">
                      {Math.abs(alert.strike_price - spotPrice)} points from spot
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-lg font-bold text-amber-600">
                      ${(Math.abs(alert.net_gamma_exposure) / 1000000).toFixed(1)}M
                    </div>
                    <div className="text-sm text-gray-600">High exposure risk</div>
                  </div>
                </div>
              ))}
              {proximityAlerts.length === 0 && (
                <div className="text-center text-gray-500 py-4">No proximity alerts detected</div>
              )}
            </div>
          </div>
        </div>

        {/* Market Structure Analysis */}
        <div className="bg-gray-100 rounded-lg p-6 space-y-4">
          <h4 className="font-semibold flex items-center gap-2 text-gray-900">
            <Zap className="h-4 w-4 text-blue-500" />
            Market Structure Analysis
          </h4>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
            <div className="space-y-2">
              <div className="font-medium text-gray-900">Gamma Environment</div>
              <div className="text-gray-600">
                {totalNetGamma > 1000000
                  ? "Positive gamma: Dealers provide liquidity, suppress volatility"
                  : totalNetGamma < -1000000
                    ? "Negative gamma: Dealers amplify moves, increase volatility"
                    : "Neutral gamma: Mixed dealer positioning"}
              </div>
            </div>
            <div className="space-y-2">
              <div className="font-medium text-gray-900">Pin Risk Assessment</div>
              <div className="text-gray-600">
                {proximityAlerts.length > 2
                  ? "High pin risk: Multiple large exposures near spot"
                  : proximityAlerts.length > 0
                    ? "Medium pin risk: Some exposure near current price"
                    : "Low pin risk: Minimal exposure concentration"}
              </div>
            </div>
            <div className="space-y-2">
              <div className="font-medium text-gray-900">Volatility Expectation</div>
              <div className="text-gray-600">
                {Math.abs(totalNetGamma) > 5000000
                  ? "Low realized volatility expected from high gamma"
                  : "Higher volatility potential from lower gamma exposure"}
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
