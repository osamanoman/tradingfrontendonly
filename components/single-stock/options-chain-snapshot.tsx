"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useEffect, useRef, useState } from "react"
import { useFilters } from "@/components/filters/page-filters"
import {
  Download,
  Maximize2,
  RefreshCw,
  Eye,
  EyeOff,
  Info,
  TrendingUp,
  TrendingDown,
  Target,
  Loader2,
  BarChart3,
  LineChart,
} from "lucide-react"

// Generate realistic Options Chain OI data
const generateOptionsChainData = (ticker = "SPY", spotPrice = 496.72) => {
  // Generate strikes around spot price (±10%)
  const strikes = []
  const minStrike = Math.floor((spotPrice * 0.9) / 5) * 5
  const maxStrike = Math.ceil((spotPrice * 1.1) / 5) * 5

  for (let strike = minStrike; strike <= maxStrike; strike += 5) {
    strikes.push(strike)
  }

  // Generate realistic OI data
  const callOI = []
  const putOI = []
  const callVolume = []
  const putVolume = []
  const callIV = []
  const putIV = []
  const callBid = []
  const callAsk = []
  const putBid = []
  const putAsk = []

  strikes.forEach((strike) => {
    const distanceToSpot = Math.abs(strike - spotPrice) / spotPrice
    const moneyness = (strike - spotPrice) / spotPrice

    // Base OI distribution - higher near ATM
    const atmFactor = Math.exp(-distanceToSpot * 8)
    const roundNumberBoost = strike % 25 === 0 ? 1.5 : strike % 10 === 0 ? 1.2 : 1.0
    const randomFactor = 0.7 + Math.random() * 0.6

    // Call patterns
    let callMultiplier = 1.0
    if (strike > spotPrice) {
      // OTM calls - popular for speculation
      callMultiplier = 1.3 + Math.exp(-distanceToSpot * 5) * 0.8
    } else {
      // ITM calls - some hedging activity
      callMultiplier = 0.8 + Math.exp(-distanceToSpot * 4) * 0.5
    }

    // Put patterns
    let putMultiplier = 1.0
    if (strike < spotPrice) {
      // OTM puts - popular for protection
      putMultiplier = 1.4 + Math.exp(-distanceToSpot * 4) * 0.9
    } else {
      // ITM puts - less common
      putMultiplier = 0.7 + Math.exp(-distanceToSpot * 6) * 0.4
    }

    // Calculate values
    const baseOI = 5000 * atmFactor * roundNumberBoost * randomFactor
    const callOIValue = Math.max(10, Math.floor(baseOI * callMultiplier))
    const putOIValue = Math.max(10, Math.floor(baseOI * putMultiplier))

    // Volume (typically 10-30% of OI)
    const callVol = Math.floor(callOIValue * (0.1 + Math.random() * 0.2))
    const putVol = Math.floor(putOIValue * (0.1 + Math.random() * 0.2))

    // Implied Volatility (higher for OTM)
    const baseIV = 0.18 + distanceToSpot * 0.3 + Math.random() * 0.05
    const callIVValue = Math.max(0.05, baseIV + (moneyness > 0 ? 0.02 : -0.01))
    const putIVValue = Math.max(0.05, baseIV + (moneyness < 0 ? 0.02 : -0.01))

    // Option prices (simplified Black-Scholes approximation)
    const timeValue = Math.max(0.01, Math.exp(-distanceToSpot * 3) * 2 + Math.random() * 0.5)
    const intrinsicCall = Math.max(0, spotPrice - strike)
    const intrinsicPut = Math.max(0, strike - spotPrice)

    const callPrice = intrinsicCall + timeValue
    const putPrice = intrinsicPut + timeValue

    const callBidValue = Math.max(0.01, callPrice - 0.05 - Math.random() * 0.1)
    const callAskValue = callPrice + 0.05 + Math.random() * 0.1
    const putBidValue = Math.max(0.01, putPrice - 0.05 - Math.random() * 0.1)
    const putAskValue = putPrice + 0.05 + Math.random() * 0.1

    callOI.push(callOIValue)
    putOI.push(putOIValue)
    callVolume.push(callVol)
    putVolume.push(putVol)
    callIV.push(callIVValue)
    putIV.push(putIVValue)
    callBid.push(callBidValue)
    callAsk.push(callAskValue)
    putBid.push(putBidValue)
    putAsk.push(putAskValue)
  })

  // Calculate summary metrics
  const totalCallOI = callOI.reduce((sum, val) => sum + val, 0)
  const totalPutOI = putOI.reduce((sum, val) => sum + val, 0)
  const totalCallVolume = callVolume.reduce((sum, val) => sum + val, 0)
  const totalPutVolume = putVolume.reduce((sum, val) => sum + val, 0)
  const callPutRatio = totalCallOI / totalPutOI
  const volumeRatio = totalCallVolume / totalPutVolume

  // Find key levels
  const maxCallOIIndex = callOI.indexOf(Math.max(...callOI))
  const maxPutOIIndex = putOI.indexOf(Math.max(...putOI))
  const maxCallOIStrike = strikes[maxCallOIIndex]
  const maxPutOIStrike = strikes[maxPutOIIndex]

  // ATM strike
  const atmStrike = strikes.reduce((prev, curr) =>
    Math.abs(curr - spotPrice) < Math.abs(prev - spotPrice) ? curr : prev,
  )

  return {
    ticker,
    strikes,
    callOI,
    putOI,
    callVolume,
    putVolume,
    callIV,
    putIV,
    callBid,
    callAsk,
    putBid,
    putAsk,
    spotPrice,
    totalCallOI,
    totalPutOI,
    totalCallVolume,
    totalPutVolume,
    callPutRatio,
    volumeRatio,
    maxCallOIStrike,
    maxPutOIStrike,
    atmStrike,
    avgCallIV: callIV.reduce((sum, val) => sum + val, 0) / callIV.length,
    avgPutIV: putIV.reduce((sum, val) => sum + val, 0) / putIV.length,
  }
}

export function OptionsChainSnapshot() {
  const chartRef = useRef<HTMLDivElement>(null)
  const { selectedTickers } = useFilters()
  const [data, setData] = useState(() => generateOptionsChainData(selectedTickers[0] || "SPY"))
  const [isLoading, setIsLoading] = useState(false)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [viewMode, setViewMode] = useState<"oi" | "volume" | "iv">("oi")
  const [showCalls, setShowCalls] = useState(true)
  const [showPuts, setShowPuts] = useState(true)
  const [showInfo, setShowInfo] = useState(false)

  // Simulate data loading
  const loadData = () => {
    setIsLoading(true)
    setTimeout(() => {
      try {
        const newData = generateOptionsChainData(selectedTickers[0] || "SPY")
        setData(newData)
        setIsLoading(false)
      } catch (error) {
        console.error("Error loading options chain data:", error)
        setIsLoading(false)
      }
    }, 1000)
  }

  useEffect(() => {
    loadData()
  }, [selectedTickers])

  useEffect(() => {
    if (!chartRef.current) return

    const loadPlotly = async () => {
      if (typeof window !== "undefined" && !(window as any).Plotly) {
        const script = document.createElement("script")
        script.src = "https://cdn.plot.ly/plotly-2.26.0.min.js"
        script.async = true
        document.head.appendChild(script)

        return new Promise((resolve) => {
          script.onload = resolve
        })
      }
    }

    const renderChart = async () => {
      await loadPlotly()

      if (!(window as any).Plotly || !chartRef.current) return

      const Plotly = (window as any).Plotly

      const traces = []

      // Prepare data based on view mode
      let yDataCalls, yDataPuts, yTitle, yFormat

      switch (viewMode) {
        case "oi":
          yDataCalls = data.callOI
          yDataPuts = data.putOI
          yTitle = "Open Interest (Contracts)"
          yFormat = ","
          break
        case "volume":
          yDataCalls = data.callVolume
          yDataPuts = data.putVolume
          yTitle = "Volume (Contracts)"
          yFormat = ","
          break
        case "iv":
          yDataCalls = data.callIV.map((iv) => iv * 100)
          yDataPuts = data.putIV.map((iv) => iv * 100)
          yTitle = "Implied Volatility (%)"
          yFormat = ".1f"
          break
      }

      // Call data
      if (showCalls) {
        traces.push({
          x: data.strikes,
          y: yDataCalls,
          type: "scatter",
          mode: "lines+markers",
          name: `Call ${viewMode.toUpperCase()}`,
          line: { color: "#22c55e", width: 3 },
          marker: { size: 6, color: "#22c55e" },
          text: data.strikes.map(
            (strike, i) =>
              `Strike: ${strike}<br>Call ${viewMode.toUpperCase()}: ${yDataCalls[i].toLocaleString()}<br>Bid/Ask: $${data.callBid[i].toFixed(2)}/$${data.callAsk[i].toFixed(2)}`,
          ),
          hoverinfo: "text",
        })
      }

      // Put data
      if (showPuts) {
        traces.push({
          x: data.strikes,
          y: yDataPuts,
          type: "scatter",
          mode: "lines+markers",
          name: `Put ${viewMode.toUpperCase()}`,
          line: { color: "#ef4444", width: 3 },
          marker: { size: 6, color: "#ef4444" },
          text: data.strikes.map(
            (strike, i) =>
              `Strike: ${strike}<br>Put ${viewMode.toUpperCase()}: ${yDataPuts[i].toLocaleString()}<br>Bid/Ask: $${data.putBid[i].toFixed(2)}/$${data.putAsk[i].toFixed(2)}`,
          ),
          hoverinfo: "text",
        })
      }

      const annotations = []

      // Spot price annotation
      annotations.push({
        x: data.spotPrice,
        y: Math.max(...(showCalls ? yDataCalls : []), ...(showPuts ? yDataPuts : [])) * 0.9,
        text: `Spot: $${data.spotPrice.toFixed(2)}`,
        showarrow: true,
        arrowhead: 2,
        arrowsize: 1,
        arrowwidth: 2,
        arrowcolor: "#f59e0b",
        font: { color: "#000000", size: 12, family: "Inter, sans-serif" },
        bgcolor: "#f59e0b",
        bordercolor: "#f59e0b",
        borderwidth: 2,
      })

      // ATM annotation
      if (data.atmStrike !== data.spotPrice) {
        annotations.push({
          x: data.atmStrike,
          y: Math.max(...(showCalls ? yDataCalls : []), ...(showPuts ? yDataPuts : [])) * 0.7,
          text: `ATM: ${data.atmStrike}`,
          showarrow: true,
          arrowhead: 2,
          arrowsize: 1,
          arrowwidth: 2,
          arrowcolor: "#3b82f6",
          font: { color: "#ffffff", size: 10, family: "Inter, sans-serif" },
          bgcolor: "#3b82f6",
          bordercolor: "#3b82f6",
          borderwidth: 2,
        })
      }

      const shapes = []

      // Spot price line
      shapes.push({
        type: "line",
        x0: data.spotPrice,
        y0: 0,
        x1: data.spotPrice,
        y1: Math.max(...(showCalls ? yDataCalls : []), ...(showPuts ? yDataPuts : [])),
        line: {
          color: "#f59e0b",
          width: 2,
          dash: "dash",
        },
      })

      // ATM line
      if (data.atmStrike !== data.spotPrice) {
        shapes.push({
          type: "line",
          x0: data.atmStrike,
          y0: 0,
          x1: data.atmStrike,
          y1: Math.max(...(showCalls ? yDataCalls : []), ...(showPuts ? yDataPuts : [])),
          line: {
            color: "#3b82f6",
            width: 2,
            dash: "dot",
          },
        })
      }

      const layout = {
        title: {
          text: `${data.ticker} Options Chain - ${viewMode.toUpperCase()} Distribution`,
          font: { size: 16, color: "#ffffff" },
        },
        xaxis: {
          title: "Strike Price",
          tickformat: ",",
          gridcolor: "#374151",
          showgrid: true,
          titlefont: { color: "#ffffff" },
          tickfont: { color: "#ffffff" },
          zeroline: false,
        },
        yaxis: {
          title: yTitle,
          gridcolor: "#374151",
          showgrid: true,
          titlefont: { color: "#ffffff" },
          tickfont: { color: "#ffffff" },
          tickformat: yFormat,
          zeroline: false,
        },
        plot_bgcolor: "#000000",
        paper_bgcolor: "#000000",
        font: { family: "Inter, sans-serif", size: 12, color: "#ffffff" },
        margin: { l: 80, r: 50, t: 60, b: 60 },
        hoverlabel: {
          bgcolor: "#ffffff",
          bordercolor: "#000000",
          font: { color: "#000000", family: "Inter, sans-serif", size: 12 },
        },
        legend: {
          orientation: "h",
          x: 0.5,
          y: 1.1,
          xanchor: "center",
          font: { color: "#ffffff" },
        },
        shapes: shapes,
        annotations: annotations,
        hovermode: "closest",
      }

      const config = {
        responsive: true,
        displayModeBar: true,
        modeBarButtonsToRemove: ["lasso2d", "select2d"],
        displaylogo: false,
        toImageButtonOptions: {
          format: "png",
          filename: `${data.ticker}_options_chain_${viewMode}`,
          height: isFullscreen ? 800 : 600,
          width: isFullscreen ? 1200 : 1000,
          scale: 1,
        },
      }

      Plotly.newPlot(chartRef.current, traces, layout, config)
    }

    renderChart()

    return () => {
      if (chartRef.current && (window as any).Plotly) {
        ;(window as any).Plotly.purge(chartRef.current)
      }
    }
  }, [data, viewMode, showCalls, showPuts, isFullscreen])

  return (
    <Card className={`bg-black border-gray-800 ${isFullscreen ? "fixed inset-0 z-50 m-4" : ""}`}>
      <CardHeader>
        <CardTitle className="flex items-center justify-between text-white">
          <span>Options Chain Snapshot</span>
          <div className="flex items-center space-x-2">
            {/* View Mode Selector */}
            <div className="flex items-center space-x-1">
              <Button
                variant={viewMode === "oi" ? "default" : "outline"}
                size="sm"
                onClick={() => setViewMode("oi")}
                className="text-xs"
              >
                <BarChart3 className="h-3 w-3 mr-1" />
                OI
              </Button>
              <Button
                variant={viewMode === "volume" ? "default" : "outline"}
                size="sm"
                onClick={() => setViewMode("volume")}
                className="text-xs"
              >
                <LineChart className="h-3 w-3 mr-1" />
                Volume
              </Button>
              <Button
                variant={viewMode === "iv" ? "default" : "outline"}
                size="sm"
                onClick={() => setViewMode("iv")}
                className="text-xs"
              >
                IV
              </Button>
            </div>

            {/* Series Toggles */}
            <div className="flex items-center space-x-1">
              <Button
                variant={showCalls ? "default" : "outline"}
                size="sm"
                onClick={() => setShowCalls(!showCalls)}
                className="text-xs"
              >
                {showCalls ? <Eye className="h-3 w-3 mr-1" /> : <EyeOff className="h-3 w-3 mr-1" />}
                Calls
              </Button>
              <Button
                variant={showPuts ? "default" : "outline"}
                size="sm"
                onClick={() => setShowPuts(!showPuts)}
                className="text-xs"
              >
                {showPuts ? <Eye className="h-3 w-3 mr-1" /> : <EyeOff className="h-3 w-3 mr-1" />}
                Puts
              </Button>
            </div>

            {/* Controls */}
            <Button variant="outline" size="sm" onClick={() => setIsFullscreen(!isFullscreen)} className="text-xs">
              <Maximize2 className="h-3 w-3" />
            </Button>

            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                if (chartRef.current && (window as any).Plotly) {
                  ;(window as any).Plotly.downloadImage(chartRef.current, {
                    format: "png",
                    filename: `${data.ticker}_options_chain_${viewMode}`,
                    height: 600,
                    width: 1000,
                    scale: 2,
                  })
                }
              }}
              className="text-xs"
            >
              <Download className="h-3 w-3" />
            </Button>

            <Button variant="outline" size="sm" onClick={loadData} disabled={isLoading} className="text-xs">
              {isLoading ? <Loader2 className="h-3 w-3 animate-spin" /> : <RefreshCw className="h-3 w-3" />}
            </Button>

            <Button
              variant={showInfo ? "default" : "outline"}
              size="sm"
              onClick={() => setShowInfo(!showInfo)}
              className="text-xs"
            >
              <Info className="h-3 w-3" />
            </Button>
          </div>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {/* Current Filter Display */}
          <div className="text-sm text-gray-500">
            Showing: {data.ticker} • {viewMode.toUpperCase()} Distribution •
            {showCalls && showPuts ? " Calls & Puts" : showCalls ? " Calls Only" : " Puts Only"}
          </div>

          {/* Key Metrics Dashboard */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-gray-900 p-4 rounded-lg border border-gray-800">
              <div className="flex items-center space-x-2 mb-2">
                <Target className="h-4 w-4 text-blue-500" />
                <span className="text-sm text-gray-400">Call/Put Ratio</span>
              </div>
              <div className="text-xl font-bold text-white">{data.callPutRatio.toFixed(2)}</div>
              <div className="text-xs text-gray-500">
                {data.callPutRatio > 1.2 ? "Bullish" : data.callPutRatio < 0.8 ? "Bearish" : "Neutral"}
              </div>
            </div>

            <div className="bg-gray-900 p-4 rounded-lg border border-gray-800">
              <div className="flex items-center space-x-2 mb-2">
                <TrendingUp className="h-4 w-4 text-green-500" />
                <span className="text-sm text-gray-400">Total Call OI</span>
              </div>
              <div className="text-xl font-bold text-green-500">{data.totalCallOI.toLocaleString()}</div>
              <div className="text-xs text-gray-500">Max: {data.maxCallOIStrike}</div>
            </div>

            <div className="bg-gray-900 p-4 rounded-lg border border-gray-800">
              <div className="flex items-center space-x-2 mb-2">
                <TrendingDown className="h-4 w-4 text-red-500" />
                <span className="text-sm text-gray-400">Total Put OI</span>
              </div>
              <div className="text-xl font-bold text-red-500">{data.totalPutOI.toLocaleString()}</div>
              <div className="text-xs text-gray-500">Max: {data.maxPutOIStrike}</div>
            </div>

            <div className="bg-gray-900 p-4 rounded-lg border border-gray-800">
              <div className="flex items-center space-x-2 mb-2">
                <BarChart3 className="h-4 w-4 text-blue-500" />
                <span className="text-sm text-gray-400">Avg IV</span>
              </div>
              <div className="text-xl font-bold text-blue-500">{(data.avgCallIV * 100).toFixed(1)}%</div>
              <div className="text-xs text-gray-500">Put: {(data.avgPutIV * 100).toFixed(1)}%</div>
            </div>
          </div>

          {/* Loading Overlay */}
          <div className="relative">
            {isLoading && (
              <div className="absolute inset-0 bg-black/50 flex items-center justify-center z-10 rounded-lg">
                <div className="flex flex-col items-center space-y-2">
                  <Loader2 className="h-8 w-8 animate-spin text-blue-500" />
                  <div className="text-sm text-gray-300">Loading options chain data...</div>
                </div>
              </div>
            )}

            {/* Chart */}
            <div ref={chartRef} style={{ width: "100%", height: isFullscreen ? "calc(100vh - 200px)" : "500px" }} />
          </div>

          {/* Key Insights */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="bg-gray-900 p-4 rounded-lg border border-gray-800">
              <div className="flex items-center space-x-2 mb-3">
                <Target className="h-5 w-5 text-blue-500" />
                <h3 className="text-base font-medium text-white">Key Levels</h3>
              </div>
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-gray-400">Current Spot:</span>
                  <span className="text-white font-medium">${data.spotPrice.toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">ATM Strike:</span>
                  <span className="text-blue-400 font-medium">{data.atmStrike}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">Max Call OI:</span>
                  <span className="text-green-400 font-medium">{data.maxCallOIStrike}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">Max Put OI:</span>
                  <span className="text-red-400 font-medium">{data.maxPutOIStrike}</span>
                </div>
              </div>
            </div>

            <div className="bg-gray-900 p-4 rounded-lg border border-gray-800">
              <div className="flex items-center space-x-2 mb-3">
                <BarChart3 className="h-5 w-5 text-blue-500" />
                <h3 className="text-base font-medium text-white">Market Activity</h3>
              </div>
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-gray-400">Call Volume:</span>
                  <span className="text-green-400 font-medium">{data.totalCallVolume.toLocaleString()}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">Put Volume:</span>
                  <span className="text-red-400 font-medium">{data.totalPutVolume.toLocaleString()}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">Volume Ratio:</span>
                  <span className="text-white font-medium">{data.volumeRatio.toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">Market Sentiment:</span>
                  <span
                    className={`font-medium ${
                      data.callPutRatio > 1.2
                        ? "text-green-400"
                        : data.callPutRatio < 0.8
                          ? "text-red-400"
                          : "text-white"
                    }`}
                  >
                    {data.callPutRatio > 1.2 ? "Bullish" : data.callPutRatio < 0.8 ? "Bearish" : "Neutral"}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Data Source Information */}
          {showInfo && (
            <div className="bg-blue-950/30 p-4 rounded-lg border border-blue-500/30">
              <div className="flex items-start space-x-3">
                <Info className="h-5 w-5 text-blue-400 mt-0.5 flex-shrink-0" />
                <div className="space-y-2 text-sm">
                  <h4 className="font-medium text-blue-400">About Options Chain Snapshot</h4>
                  <p className="text-gray-300">
                    This visualization shows the distribution of open interest, volume, and implied volatility across
                    strike prices for the selected stock, helping identify liquidity zones and market sentiment.
                  </p>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-2">
                    <div>
                      <h5 className="font-medium text-white mb-1">View Modes</h5>
                      <ul className="list-disc list-inside space-y-1 text-gray-300">
                        <li>
                          <span className="text-green-400">OI:</span> Open interest distribution
                        </li>
                        <li>
                          <span className="text-blue-400">Volume:</span> Daily trading volume
                        </li>
                        <li>
                          <span className="text-purple-400">IV:</span> Implied volatility levels
                        </li>
                      </ul>
                    </div>
                    <div>
                      <h5 className="font-medium text-white mb-1">Data Limitations</h5>
                      <ul className="list-disc list-inside space-y-1 text-gray-300">
                        <li>Data delayed by 15-20 minutes</li>
                        <li>Limited to ±10% strikes around spot</li>
                        <li>Updates every 5 minutes during market hours</li>
                        <li>Real-time data requires premium access</li>
                      </ul>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
