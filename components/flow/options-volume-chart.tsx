"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { useEffect, useRef } from "react"
import { useFilters } from "@/components/filters/page-filters"

// Generate realistic intraday options volume data
const generateOptionsVolumeData = () => {
  const timeLabels = []
  const timestamps = []
  const callVolume = []
  const putVolume = []
  const totalVolume = []
  const callPutRatio = []
  const unusualActivity = []
  const premiumFlow = []

  // Generate 15-minute intervals from 9:30 AM to 4:00 PM EST (26 intervals)
  const startTime = new Date()
  startTime.setHours(9, 30, 0, 0)

  let cumulativeCallVolume = 0
  let cumulativePutVolume = 0
  let cumulativePremium = 0

  for (let i = 0; i < 26; i++) {
    const currentTime = new Date(startTime.getTime() + i * 15 * 60 * 1000)
    const timeString = currentTime.toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    })

    timeLabels.push(timeString)
    timestamps.push(currentTime)

    // Simulate realistic volume patterns
    const hourOfDay = currentTime.getHours() + currentTime.getMinutes() / 60
    let volumeMultiplier = 1.0

    // Volume patterns throughout the day
    if (hourOfDay < 10.5)
      volumeMultiplier = 2.2 // Opening hour surge
    else if (hourOfDay < 11.5)
      volumeMultiplier = 1.4 // Post-open activity
    else if (hourOfDay > 12 && hourOfDay < 14)
      volumeMultiplier = 0.7 // Lunch lull
    else if (hourOfDay > 14.5 && hourOfDay < 15.5)
      volumeMultiplier = 1.6 // Afternoon pickup
    else if (hourOfDay > 15.5)
      volumeMultiplier = 2.8 // Closing hour surge
    else volumeMultiplier = 1.0 // Normal trading

    // Add some randomness and occasional spikes
    const randomFactor = 0.7 + Math.random() * 0.6 // 0.7 to 1.3
    const spikeChance = Math.random()
    const spikeFactor = spikeChance < 0.05 ? 2.5 + Math.random() * 2 : 1 // 5% chance of 2.5-4.5x spike

    volumeMultiplier *= randomFactor * spikeFactor

    // Base volumes (realistic for SPX/NDX)
    const baseCallVolume = Math.floor((25000 + Math.random() * 15000) * volumeMultiplier)
    const basePutVolume = Math.floor((20000 + Math.random() * 12000) * volumeMultiplier)

    // Add market sentiment bias (calls vs puts)
    const sentimentBias = Math.sin((i / 25) * Math.PI * 2) * 0.3 // Cyclical sentiment
    const callMultiplier = 1 + sentimentBias + (Math.random() - 0.5) * 0.4
    const putMultiplier = 1 - sentimentBias + (Math.random() - 0.5) * 0.4

    const currentCallVolume = Math.max(1000, Math.floor(baseCallVolume * callMultiplier))
    const currentPutVolume = Math.max(1000, Math.floor(basePutVolume * putMultiplier))
    const currentTotalVolume = currentCallVolume + currentPutVolume

    callVolume.push(currentCallVolume)
    putVolume.push(currentPutVolume)
    totalVolume.push(currentTotalVolume)

    // Calculate call/put ratio
    const ratio = currentCallVolume / currentPutVolume
    callPutRatio.push(ratio)

    // Track cumulative volumes
    cumulativeCallVolume += currentCallVolume
    cumulativePutVolume += currentPutVolume

    // Detect unusual activity (volume spikes)
    const avgVolume = totalVolume.length > 3 ? totalVolume.slice(-3).reduce((a, b) => a + b, 0) / 3 : currentTotalVolume
    const isUnusual = currentTotalVolume > avgVolume * 1.8
    unusualActivity.push(isUnusual)

    // Calculate premium flow (simplified)
    const avgPremium = 15 + Math.random() * 25 // $15-40 average premium
    const currentPremiumFlow = (currentTotalVolume * avgPremium) / 1000000 // Convert to millions
    premiumFlow.push(currentPremiumFlow)
    cumulativePremium += currentPremiumFlow
  }

  return {
    timeLabels,
    timestamps,
    callVolume,
    putVolume,
    totalVolume,
    callPutRatio,
    unusualActivity,
    premiumFlow,
    cumulativeCallVolume,
    cumulativePutVolume,
    cumulativePremium,
    maxVolume: Math.max(...totalVolume),
    maxCallVolume: Math.max(...callVolume),
    maxPutVolume: Math.max(...putVolume),
    avgCallPutRatio: callPutRatio.reduce((a, b) => a + b, 0) / callPutRatio.length,
  }
}

export function OptionsVolumeChart() {
  const chartRef = useRef<HTMLDivElement>(null)
  const { selectedTickers, selectedExpiry, contractType } = useFilters()
  const data = generateOptionsVolumeData()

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
          y: data.callVolume,
          type: "bar" as const,
          name: "Call Volume",
          marker: {
            color: "rgba(34, 197, 94, 0.8)", // Green for calls
            line: {
              color: "rgba(34, 197, 94, 1)",
              width: 1,
            },
          },
          hovertemplate:
            "<b style='color: #1f2937'>Time:</b> <span style='color: #1f2937'>%{x}</span><br>" +
            "<b style='color: #1f2937'>Call Volume:</b> <span style='color: #1f2937'>%{y:,} contracts</span><br>" +
            "<b style='color: #1f2937'>Premium Flow:</b> <span style='color: #1f2937'>$%{customdata[0]:.1f}M</span><br>" +
            "<b style='color: #1f2937'>C/P Ratio:</b> <span style='color: #1f2937'>%{customdata[1]:.2f}</span><br>" +
            "<extra></extra>",
          customdata: data.timeLabels.map((_, i) => [data.premiumFlow[i], data.callPutRatio[i]]),
        },
        {
          x: data.timeLabels,
          y: data.putVolume,
          type: "bar" as const,
          name: "Put Volume",
          marker: {
            color: "rgba(239, 68, 68, 0.8)", // Red for puts
            line: {
              color: "rgba(239, 68, 68, 1)",
              width: 1,
            },
          },
          hovertemplate:
            "<b style='color: #1f2937'>Time:</b> <span style='color: #1f2937'>%{x}</span><br>" +
            "<b style='color: #1f2937'>Put Volume:</b> <span style='color: #1f2937'>%{y:,} contracts</span><br>" +
            "<b style='color: #1f2937'>Premium Flow:</b> <span style='color: #1f2937'>$%{customdata[0]:.1f}M</span><br>" +
            "<b style='color: #1f2937'>C/P Ratio:</b> <span style='color: #1f2937'>%{customdata[1]:.2f}</span><br>" +
            "<extra></extra>",
          customdata: data.timeLabels.map((_, i) => [data.premiumFlow[i], data.callPutRatio[i]]),
        },
        {
          x: data.timeLabels,
          y: data.callPutRatio,
          type: "scatter" as const,
          mode: "lines+markers" as const,
          name: "Call/Put Ratio",
          yaxis: "y2",
          line: {
            color: "rgba(168, 85, 247, 0.9)", // Purple
            width: 3,
          },
          marker: {
            color: "rgba(168, 85, 247, 0.8)",
            size: 6,
          },
          hovertemplate:
            "<b style='color: #1f2937'>Time:</b> <span style='color: #1f2937'>%{x}</span><br>" +
            "<b style='color: #1f2937'>C/P Ratio:</b> <span style='color: #1f2937'>%{y:.2f}</span><br>" +
            "<b style='color: #1f2937'>Total Volume:</b> <span style='color: #1f2937'>%{customdata:,}</span><br>" +
            "<extra></extra>",
          customdata: data.totalVolume,
        },
      ]

      // Find unusual activity periods
      const unusualPeriods = data.timeLabels
        .map((time, i) => ({ time, volume: data.totalVolume[i], unusual: data.unusualActivity[i] }))
        .filter((period) => period.unusual)

      const layout = {
        title: {
          text: "Intraday Options Volume & Flow (15-min buckets)",
          font: { size: 16, color: "#e5e7eb" },
        },
        xaxis: {
          title: "Time (15-min intervals)",
          gridcolor: "rgba(156, 163, 175, 0.3)",
          showgrid: true,
          titlefont: { color: "#e5e7eb" },
          tickfont: { color: "#e5e7eb" },
          tickangle: -45,
        },
        yaxis: {
          title: "Volume (Contracts)",
          gridcolor: "rgba(156, 163, 175, 0.3)",
          showgrid: true,
          titlefont: { color: "#e5e7eb" },
          tickfont: { color: "#e5e7eb" },
          side: "left",
        },
        yaxis2: {
          title: "Call/Put Ratio",
          titlefont: { color: "#a855f7" },
          tickfont: { color: "#a855f7" },
          overlaying: "y",
          side: "right",
          showgrid: false,
        },
        barmode: "stack",
        hovermode: "x unified",
        plot_bgcolor: "rgba(0,0,0,0)",
        paper_bgcolor: "rgba(0,0,0,0)",
        font: { family: "Inter, sans-serif", size: 12, color: "#e5e7eb" },
        margin: { l: 70, r: 70, t: 60, b: 80 },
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
            y0: 0,
            x1: "09:30",
            y1: data.maxVolume * 1.1,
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
            y0: 0,
            x1: "16:00",
            y1: data.maxVolume * 1.1,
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
            y0: 0,
            x1: "14:00",
            y1: data.maxVolume * 1.1,
            fillcolor: "rgba(156, 163, 175, 0.1)",
            line: { width: 0 },
          },
          // Highlight unusual activity periods
          ...unusualPeriods.slice(0, 3).map((period) => ({
            type: "rect",
            x0: period.time,
            y0: 0,
            x1: period.time,
            y1: period.volume,
            fillcolor: "rgba(255, 193, 7, 0.3)",
            line: { color: "rgba(255, 193, 7, 0.8)", width: 2 },
          })),
        ],
        annotations: [
          // Market open annotation
          {
            x: "09:30",
            y: data.maxVolume * 1.05,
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
            y: data.maxVolume * 1.05,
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
            y: data.maxVolume * 0.9,
            text: "Lunch Period",
            showarrow: false,
            font: { color: "#9ca3af", size: 9 },
            bgcolor: "rgba(156, 163, 175, 0.1)",
            bordercolor: "rgba(156, 163, 175, 0.3)",
            borderwidth: 1,
          },
          // Add unusual activity annotations
          ...unusualPeriods.slice(0, 2).map((period, index) => ({
            x: period.time,
            y: period.volume * 1.1,
            text: `Unusual Activity<br>${period.volume.toLocaleString()}`,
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
          filename: "options_volume_flow",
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
  const totalCallVolume = data.cumulativeCallVolume
  const totalPutVolume = data.cumulativePutVolume
  const totalSessionVolume = totalCallVolume + totalPutVolume
  const sessionCallPutRatio = totalCallVolume / totalPutVolume
  const currentCallPutRatio = data.callPutRatio[data.callPutRatio.length - 1]
  const maxVolumeTime = data.timeLabels[data.totalVolume.indexOf(data.maxVolume)]
  const unusualActivityCount = data.unusualActivity.filter(Boolean).length

  return (
    <Card>
      <CardHeader>
        <CardTitle>Intraday Options Volume & Flow</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {/* Current Filter Display */}
          <div className="text-sm text-muted-foreground">
            Showing: {selectedTickers.join(", ")} • {selectedExpiry === "all" ? "All Expiries" : selectedExpiry} •{" "}
            {contractType}
          </div>

          {/* Key Metrics */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 p-4 bg-muted/30 rounded-lg">
            <div className="text-center">
              <div className="text-2xl font-bold text-white">{totalSessionVolume.toLocaleString()}</div>
              <div className="text-sm text-gray-300">Total Session Volume</div>
              <div className="text-xs text-gray-400">
                {totalCallVolume.toLocaleString()} calls + {totalPutVolume.toLocaleString()} puts
              </div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-purple-600">{sessionCallPutRatio.toFixed(2)}</div>
              <div className="text-sm text-gray-300">Session C/P Ratio</div>
              <div className="text-xs text-gray-400">Current: {currentCallPutRatio.toFixed(2)}</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-yellow-600">{data.maxVolume.toLocaleString()}</div>
              <div className="text-sm text-gray-300">Peak 15-min Volume</div>
              <div className="text-xs text-gray-400">at {maxVolumeTime}</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-orange-600">${data.cumulativePremium.toFixed(1)}M</div>
              <div className="text-sm text-gray-300">Total Premium Flow</div>
              <div className="text-xs text-gray-400">{unusualActivityCount} unusual periods</div>
            </div>
          </div>

          {/* Chart */}
          <div ref={chartRef} style={{ width: "100%", height: "500px" }} />

          {/* Chart Description */}
          <div className="text-sm text-gray-300 space-y-2">
            <p>
              <strong>Options Volume & Flow Analysis:</strong> This stacked bar chart shows call volume, put volume, and
              call/put ratio in 15-minute buckets throughout the trading day. Volume spikes indicate unusual activity
              and potential market-moving events.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <strong>Key Indicators:</strong>
                <ul className="list-disc list-inside mt-1 space-y-1 text-gray-300">
                  <li>
                    <span className="text-green-400">Green bars:</span> Call volume (bullish sentiment)
                  </li>
                  <li>
                    <span className="text-red-400">Red bars:</span> Put volume (bearish sentiment)
                  </li>
                  <li>
                    <span className="text-purple-400">Purple line:</span> Call/Put ratio (sentiment indicator)
                  </li>
                  <li>
                    <span className="text-yellow-400">Yellow highlights:</span> Unusual activity periods
                  </li>
                  <li>
                    <span className="text-gray-400">Gray area:</span> Lunch period (lower volume)
                  </li>
                </ul>
              </div>
              <div>
                <strong>Trading Implications:</strong>
                <ul className="list-disc list-inside mt-1 space-y-1 text-gray-300">
                  <li>High C/P ratio (&gt;1.5) = bullish sentiment</li>
                  <li>Low C/P ratio (&lt;0.8) = bearish sentiment</li>
                  <li>Volume spikes = institutional activity</li>
                  <li>Opening/closing surges = positioning flows</li>
                  <li>Unusual activity = potential catalysts</li>
                </ul>
              </div>
            </div>
          </div>

          {/* Volume Analysis Tables */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Volume Distribution</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex justify-between">
                    <span className="text-gray-300">Call Volume %:</span>
                    <span className="font-medium text-green-400">
                      {((totalCallVolume / totalSessionVolume) * 100).toFixed(1)}%
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-300">Put Volume %:</span>
                    <span className="font-medium text-red-400">
                      {((totalPutVolume / totalSessionVolume) * 100).toFixed(1)}%
                    </span>
                  </div>
                  <div className="flex justify-between border-t pt-2">
                    <span className="text-gray-300">Avg 15-min Volume:</span>
                    <span className="font-medium text-white">
                      {Math.floor(totalSessionVolume / data.timeLabels.length).toLocaleString()}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-300">Peak vs Avg:</span>
                    <span className="font-medium text-white">
                      {(data.maxVolume / (totalSessionVolume / data.timeLabels.length)).toFixed(1)}x
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-300">Volume Volatility:</span>
                    <span className="font-medium text-white">
                      {(
                        Math.sqrt(
                          data.totalVolume.reduce((sum, vol) => {
                            const avg = totalSessionVolume / data.timeLabels.length
                            return sum + Math.pow(vol - avg, 2)
                          }, 0) / data.totalVolume.length,
                        ) /
                        (totalSessionVolume / data.timeLabels.length)
                      ).toFixed(2)}
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">Session Highlights</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex justify-between">
                    <span className="text-gray-300">Peak Call Volume:</span>
                    <span className="font-medium text-green-400">{data.maxCallVolume.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-300">Peak Put Volume:</span>
                    <span className="font-medium text-red-400">{data.maxPutVolume.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-300">Max C/P Ratio:</span>
                    <span className="font-medium text-purple-400">{Math.max(...data.callPutRatio).toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-300">Min C/P Ratio:</span>
                    <span className="font-medium text-purple-400">{Math.min(...data.callPutRatio).toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-300">Sentiment Bias:</span>
                    <span
                      className={`font-medium ${sessionCallPutRatio > 1.2 ? "text-green-400" : sessionCallPutRatio < 0.8 ? "text-red-400" : "text-white"}`}
                    >
                      {sessionCallPutRatio > 1.2 ? "Bullish" : sessionCallPutRatio < 0.8 ? "Bearish" : "Neutral"}
                    </span>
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
