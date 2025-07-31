"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { useEffect, useRef } from "react"
import { useFilters } from "@/components/filters/page-filters"

// Generate realistic intraday Greeks time series data
const generateIntradayGreeksData = () => {
  const timeLabels = []
  const timestamps = []
  const netGamma = []
  const netDelta = []
  const netVanna = []
  const volume = []
  const spotPrices = []

  // Generate 5-minute intervals from 9:30 AM to 4:00 PM EST (78 intervals)
  const startTime = new Date()
  startTime.setHours(9, 30, 0, 0)

  let currentSpot = 4967.23
  let cumulativeGamma = 0
  let cumulativeDelta = 0
  let cumulativeVanna = 0

  for (let i = 0; i < 78; i++) {
    const currentTime = new Date(startTime.getTime() + i * 5 * 60 * 1000)
    const timeString = currentTime.toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    })

    timeLabels.push(timeString)
    timestamps.push(currentTime)

    // Simulate realistic spot price movement (small random walk)
    const priceChange = (Math.random() - 0.5) * 2 // ±1 point moves
    currentSpot += priceChange
    spotPrices.push(currentSpot)

    // Simulate realistic volume patterns (higher at open/close, lunch lull)
    const hourOfDay = currentTime.getHours() + currentTime.getMinutes() / 60
    let volumeMultiplier = 1.0

    if (hourOfDay < 10.5)
      volumeMultiplier = 1.8 // Opening hour
    else if (hourOfDay > 15.5)
      volumeMultiplier = 1.6 // Closing hour
    else if (hourOfDay > 12 && hourOfDay < 14) volumeMultiplier = 0.6 // Lunch lull

    const currentVolume = Math.floor((15000 + Math.random() * 10000) * volumeMultiplier)
    volume.push(currentVolume)

    // Simulate Greek exposures with realistic patterns
    // Gamma tends to build up during the day, especially near expiry
    const timeProgress = i / 77 // 0 to 1
    const volatilityFactor = 1 + Math.sin(timeProgress * Math.PI) * 0.3 // Volatility smile effect

    // Net Gamma (usually positive, builds throughout day)
    const gammaChange = (Math.random() - 0.3) * 2.5 * volatilityFactor // Slight positive bias
    cumulativeGamma += gammaChange
    const currentGamma = Math.max(-50, 5 + cumulativeGamma + Math.sin(timeProgress * 4) * 8)
    netGamma.push(currentGamma)

    // Net Delta (can be positive or negative, more volatile)
    const deltaChange = (Math.random() - 0.5) * 8 * volatilityFactor
    cumulativeDelta += deltaChange
    const currentDelta = cumulativeDelta + Math.cos(timeProgress * 3) * 15
    netDelta.push(currentDelta)

    // Net Vanna (typically smaller magnitude, correlated with vol changes)
    const vannaChange = (Math.random() - 0.5) * 1.5 * volatilityFactor
    cumulativeVanna += vannaChange
    const currentVanna = cumulativeVanna + Math.sin(timeProgress * 2) * 5
    netVanna.push(currentVanna)
  }

  return {
    timeLabels,
    timestamps,
    netGamma,
    netDelta,
    netVanna,
    volume,
    spotPrices,
    currentSpot,
    maxGamma: Math.max(...netGamma),
    minGamma: Math.min(...netGamma),
    maxDelta: Math.max(...netDelta),
    minDelta: Math.min(...netDelta),
    maxVanna: Math.max(...netVanna),
    minVanna: Math.min(...netVanna),
  }
}

export function IntradayGreeksChart() {
  const chartRef = useRef<HTMLDivElement>(null)
  const { selectedTickers, selectedExpiry, contractType } = useFilters()
  const data = generateIntradayGreeksData()

  useEffect(() => {
    if (!chartRef.current) return

    // Load Plotly from CDN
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

      const traces = [
        {
          x: data.timeLabels,
          y: data.netGamma,
          type: "scatter" as const,
          mode: "lines+markers" as const,
          name: "Net Gamma Exposure",
          line: {
            color: "rgba(34, 197, 94, 0.9)", // Green
            width: 3,
          },
          marker: {
            color: "rgba(34, 197, 94, 0.8)",
            size: 4,
          },
          hovertemplate:
            "<b style='color: #1f2937'>Time:</b> <span style='color: #1f2937'>%{x}</span><br>" +
            "<b style='color: #1f2937'>Net Gamma:</b> <span style='color: #1f2937'>$%{y:.1f}M</span><br>" +
            "<b style='color: #1f2937'>Volume:</b> <span style='color: #1f2937'>%{customdata[0]:,}</span><br>" +
            "<b style='color: #1f2937'>Spot Price:</b> <span style='color: #1f2937'>%{customdata[1]:.2f}</span><br>" +
            "<extra></extra>",
          customdata: data.timeLabels.map((_, i) => [data.volume[i], data.spotPrices[i]]),
        },
        {
          x: data.timeLabels,
          y: data.netDelta,
          type: "scatter" as const,
          mode: "lines+markers" as const,
          name: "Net Delta Exposure",
          line: {
            color: "rgba(59, 130, 246, 0.9)", // Blue
            width: 3,
          },
          marker: {
            color: "rgba(59, 130, 246, 0.8)",
            size: 4,
          },
          hovertemplate:
            "<b style='color: #1f2937'>Time:</b> <span style='color: #1f2937'>%{x}</span><br>" +
            "<b style='color: #1f2937'>Net Delta:</b> <span style='color: #1f2937'>$%{y:.1f}M</span><br>" +
            "<b style='color: #1f2937'>Volume:</b> <span style='color: #1f2937'>%{customdata[0]:,}</span><br>" +
            "<b style='color: #1f2937'>Spot Price:</b> <span style='color: #1f2937'>%{customdata[1]:.2f}</span><br>" +
            "<extra></extra>",
          customdata: data.timeLabels.map((_, i) => [data.volume[i], data.spotPrices[i]]),
        },
        {
          x: data.timeLabels,
          y: data.netVanna,
          type: "scatter" as const,
          mode: "lines+markers" as const,
          name: "Net Vanna Exposure",
          line: {
            color: "rgba(168, 85, 247, 0.9)", // Purple
            width: 3,
          },
          marker: {
            color: "rgba(168, 85, 247, 0.8)",
            size: 4,
          },
          hovertemplate:
            "<b style='color: #1f2937'>Time:</b> <span style='color: #1f2937'>%{x}</span><br>" +
            "<b style='color: #1f2937'>Net Vanna:</b> <span style='color: #1f2937'>$%{y:.1f}M</span><br>" +
            "<b style='color: #1f2937'>Volume:</b> <span style='color: #1f2937'>%{customdata[0]:,}</span><br>" +
            "<b style='color: #1f2937'>Spot Price:</b> <span style='color: #1f2937'>%{customdata[1]:.2f}</span><br>" +
            "<extra></extra>",
          customdata: data.timeLabels.map((_, i) => [data.volume[i], data.spotPrices[i]]),
        },
      ]

      // Find significant events (gamma flips, large moves)
      const gammaFlips = []
      const largeDeltas = []

      for (let i = 1; i < data.netGamma.length; i++) {
        // Detect gamma flips (sign changes)
        if ((data.netGamma[i - 1] < 0 && data.netGamma[i] > 0) || (data.netGamma[i - 1] > 0 && data.netGamma[i] < 0)) {
          gammaFlips.push({
            x: data.timeLabels[i],
            y: data.netGamma[i],
            text: "Gamma Flip",
          })
        }

        // Detect large delta moves
        if (Math.abs(data.netDelta[i] - data.netDelta[i - 1]) > 15) {
          largeDeltas.push({
            x: data.timeLabels[i],
            y: data.netDelta[i],
            text: "Large Delta Move",
          })
        }
      }

      const layout = {
        title: {
          text: "Intraday Net Greek Exposures Over Time",
          font: { size: 16, color: "#e5e7eb" },
        },
        xaxis: {
          title: "Time (5-min intervals)",
          gridcolor: "rgba(156, 163, 175, 0.3)",
          showgrid: true,
          titlefont: { color: "#e5e7eb" },
          tickfont: { color: "#e5e7eb" },
          tickangle: -45,
        },
        yaxis: {
          title: "Exposure Value ($M)",
          gridcolor: "rgba(156, 163, 175, 0.3)",
          showgrid: true,
          titlefont: { color: "#e5e7eb" },
          tickfont: { color: "#e5e7eb" },
          zeroline: true,
          zerolinecolor: "rgba(156, 163, 175, 0.5)",
          zerolinewidth: 2,
        },
        hovermode: "x unified",
        plot_bgcolor: "rgba(0,0,0,0)",
        paper_bgcolor: "rgba(0,0,0,0)",
        font: { family: "Inter, sans-serif", size: 12, color: "#e5e7eb" },
        margin: { l: 70, r: 40, t: 60, b: 80 },
        showlegend: true,
        legend: {
          orientation: "h",
          yanchor: "bottom",
          y: 1.02,
          xanchor: "right",
          x: 1,
          font: { color: "#e5e7eb" },
        },
        hoverlabel: {
          bgcolor: "rgba(255, 255, 255, 0.95)",
          bordercolor: "rgba(156, 163, 175, 0.5)",
          font: { color: "#1f2937", family: "Inter, sans-serif", size: 12 },
        },
        shapes: [
          // Market open line
          {
            type: "line",
            x0: "09:30",
            y0: Math.min(data.minGamma, data.minDelta, data.minVanna) * 1.1,
            x1: "09:30",
            y1: Math.max(data.maxGamma, data.maxDelta, data.maxVanna) * 1.1,
            line: {
              color: "rgba(34, 197, 94, 0.6)",
              width: 2,
              dash: "dot",
            },
          },
          // Market close line
          {
            type: "line",
            x0: "16:00",
            y0: Math.min(data.minGamma, data.minDelta, data.minVanna) * 1.1,
            x1: "16:00",
            y1: Math.max(data.maxGamma, data.maxDelta, data.maxVanna) * 1.1,
            line: {
              color: "rgba(239, 68, 68, 0.6)",
              width: 2,
              dash: "dot",
            },
          },
          // Lunch period
          {
            type: "rect",
            x0: "12:00",
            y0: Math.min(data.minGamma, data.minDelta, data.minVanna) * 1.1,
            x1: "14:00",
            y1: Math.max(data.maxGamma, data.maxDelta, data.maxVanna) * 1.1,
            fillcolor: "rgba(156, 163, 175, 0.1)",
            line: { width: 0 },
          },
        ],
        annotations: [
          // Market open annotation
          {
            x: "09:30",
            y: Math.max(data.maxGamma, data.maxDelta, data.maxVanna) * 1.05,
            text: "Market Open",
            showarrow: false,
            font: { color: "#22c55e", size: 10 },
            bgcolor: "rgba(34, 197, 94, 0.1)",
            bordercolor: "rgba(34, 197, 94, 0.3)",
            borderwidth: 1,
          },
          // Market close annotation
          {
            x: "16:00",
            y: Math.max(data.maxGamma, data.maxDelta, data.maxVanna) * 1.05,
            text: "Market Close",
            showarrow: false,
            font: { color: "#ef4444", size: 10 },
            bgcolor: "rgba(239, 68, 68, 0.1)",
            bordercolor: "rgba(239, 68, 68, 0.3)",
            borderwidth: 1,
          },
          // Lunch annotation
          {
            x: "13:00",
            y: Math.max(data.maxGamma, data.maxDelta, data.maxVanna) * 0.9,
            text: "Lunch Period",
            showarrow: false,
            font: { color: "#9ca3af", size: 9 },
            bgcolor: "rgba(156, 163, 175, 0.1)",
            bordercolor: "rgba(156, 163, 175, 0.3)",
            borderwidth: 1,
          },
          // Add gamma flip annotations
          ...gammaFlips.slice(0, 3).map((flip, index) => ({
            x: flip.x,
            y: flip.y,
            text: flip.text,
            showarrow: true,
            arrowhead: 2,
            arrowsize: 1,
            arrowwidth: 2,
            arrowcolor: "rgba(255, 193, 7, 0.8)",
            font: { color: "#000000", size: 9 },
            bgcolor: "rgba(255, 255, 255, 0.95)",
            bordercolor: "rgba(255, 193, 7, 0.8)",
            borderwidth: 1,
          })),
        ],
      }

      const config = {
        responsive: true,
        displayModeBar: true,
        modeBarButtonsToRemove: ["pan2d", "lasso2d", "select2d", "autoScale2d"],
        displaylogo: false,
        toImageButtonOptions: {
          format: "png",
          filename: "intraday_greeks",
          height: 500,
          width: 1000,
          scale: 1,
        },
      }

      Plotly.newPlot(chartRef.current, traces, layout, config)
    }

    renderChart()

    // Cleanup function
    return () => {
      if (chartRef.current && (window as any).Plotly) {
        ;(window as any).Plotly.purge(chartRef.current)
      }
    }
  }, [selectedTickers, selectedExpiry, contractType])

  // Calculate key metrics
  const currentGamma = data.netGamma[data.netGamma.length - 1]
  const currentDelta = data.netDelta[data.netDelta.length - 1]
  const currentVanna = data.netVanna[data.netVanna.length - 1]
  const gammaChange = currentGamma - data.netGamma[0]
  const deltaChange = currentDelta - data.netDelta[0]
  const vannaChange = currentVanna - data.netVanna[0]

  return (
    <Card>
      <CardHeader>
        <CardTitle>Intraday Net Gamma/Delta/Vanna</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {/* Current Filter Display */}
          <div className="text-sm text-muted-foreground">
            Showing: {selectedTickers.join(", ")} • {selectedExpiry === "all" ? "All Expiries" : selectedExpiry} •{" "}
            {contractType}
          </div>

          {/* Key Metrics */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 bg-muted/30 rounded-lg">
            <div className="text-center">
              <div className="text-2xl font-bold text-green-600">${currentGamma.toFixed(1)}M</div>
              <div className="text-sm text-gray-300">Current Net Gamma</div>
              <div className={`text-xs ${gammaChange >= 0 ? "text-green-500" : "text-red-500"}`}>
                {gammaChange >= 0 ? "+" : ""}
                {gammaChange.toFixed(1)}M from open
              </div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-blue-600">${currentDelta.toFixed(1)}M</div>
              <div className="text-sm text-gray-300">Current Net Delta</div>
              <div className={`text-xs ${deltaChange >= 0 ? "text-green-500" : "text-red-500"}`}>
                {deltaChange >= 0 ? "+" : ""}
                {deltaChange.toFixed(1)}M from open
              </div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-purple-600">${currentVanna.toFixed(1)}M</div>
              <div className="text-sm text-gray-300">Current Net Vanna</div>
              <div className={`text-xs ${vannaChange >= 0 ? "text-green-500" : "text-red-500"}`}>
                {vannaChange >= 0 ? "+" : ""}
                {vannaChange.toFixed(1)}M from open
              </div>
            </div>
          </div>

          {/* Chart */}
          <div ref={chartRef} style={{ width: "100%", height: "500px" }} />

          {/* Chart Description */}
          <div className="text-sm text-gray-300 space-y-2">
            <p>
              <strong>Intraday Greek Exposures Analysis:</strong> This time series shows how aggregate net gamma, delta,
              and vanna exposures evolve throughout the trading day. Gamma flips and large exposure changes indicate
              regime shifts in market dynamics.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <strong>Key Indicators:</strong>
                <ul className="list-disc list-inside mt-1 space-y-1 text-gray-300">
                  <li>
                    <span className="text-green-400">Green line:</span> Net Gamma Exposure (dealer hedging pressure)
                  </li>
                  <li>
                    <span className="text-blue-400">Blue line:</span> Net Delta Exposure (directional bias)
                  </li>
                  <li>
                    <span className="text-purple-400">Purple line:</span> Net Vanna Exposure (vol/spot correlation)
                  </li>
                  <li>
                    <span className="text-yellow-400">Yellow markers:</span> Gamma flip events
                  </li>
                  <li>
                    <span className="text-gray-400">Gray area:</span> Lunch period (lower volume)
                  </li>
                </ul>
              </div>
              <div>
                <strong>Trading Implications:</strong>
                <ul className="list-disc list-inside mt-1 space-y-1 text-gray-300">
                  <li>Positive gamma = dealer buying dips, selling rallies</li>
                  <li>Negative gamma = dealer amplifying moves</li>
                  <li>Gamma flips = regime change in market structure</li>
                  <li>Large delta = directional positioning bias</li>
                  <li>Vanna exposure = volatility-spot sensitivity</li>
                </ul>
              </div>
            </div>
          </div>

          {/* Exposure Summary Table */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Session Extremes</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex justify-between">
                    <span className="text-gray-300">Max Gamma:</span>
                    <span className="font-medium text-green-400">${data.maxGamma.toFixed(1)}M</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-300">Min Gamma:</span>
                    <span className="font-medium text-green-400">${data.minGamma.toFixed(1)}M</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-300">Max Delta:</span>
                    <span className="font-medium text-blue-400">${data.maxDelta.toFixed(1)}M</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-300">Min Delta:</span>
                    <span className="font-medium text-blue-400">${data.minDelta.toFixed(1)}M</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-300">Max Vanna:</span>
                    <span className="font-medium text-purple-400">${data.maxVanna.toFixed(1)}M</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-300">Min Vanna:</span>
                    <span className="font-medium text-purple-400">${data.minVanna.toFixed(1)}M</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">Market Regime Analysis</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex justify-between">
                    <span className="text-gray-300">Current Regime:</span>
                    <span className="font-medium text-white">
                      {currentGamma > 0 ? "Positive Gamma" : "Negative Gamma"}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-300">Delta Bias:</span>
                    <span className={`font-medium ${currentDelta > 0 ? "text-green-400" : "text-red-400"}`}>
                      {currentDelta > 0 ? "Bullish" : "Bearish"}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-300">Vanna Effect:</span>
                    <span className={`font-medium ${currentVanna > 0 ? "text-green-400" : "text-red-400"}`}>
                      {currentVanna > 0 ? "Positive" : "Negative"}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-300">Volatility Regime:</span>
                    <span className="font-medium text-white">
                      {Math.abs(currentGamma) > 20 ? "High Gamma" : "Low Gamma"}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-300">Current Spot:</span>
                    <span className="font-medium text-white">{data.currentSpot.toFixed(2)}</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
