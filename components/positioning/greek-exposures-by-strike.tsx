"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { useEffect, useRef } from "react"
import { useFilters } from "@/components/filters/page-filters"

// Generate realistic Greek exposures by strike
const generateGreekExposureData = (spotPrice = 4967.23) => {
  const strikes = []
  const gammaExposure = []
  const vannaExposure = []
  const charmExposure = []
  const deltaExposure = []
  const totalExposure = []
  const openInterest = []
  const distanceFromSpot = []

  // Generate strikes around spot price (±15%)
  const minStrike = Math.floor((spotPrice * 0.85) / 25) * 25
  const maxStrike = Math.ceil((spotPrice * 1.15) / 25) * 25

  for (let strike = minStrike; strike <= maxStrike; strike += 25) {
    const distanceToSpot = (strike - spotPrice) / spotPrice
    const moneyness = Math.abs(distanceToSpot)

    // Realistic OI distribution (higher near ATM)
    const totalOI = Math.max(100, Math.floor(20000 * Math.exp(-moneyness * 6) * (1 + Math.random() * 0.4)))

    // Gamma Exposure (highest near ATM, positive for market makers)
    const gammaBase = 0.012 * Math.exp(-moneyness * 10) * (1 + Math.random() * 0.3)
    const gammaExp = (gammaBase * totalOI * Math.pow(spotPrice, 2)) / 1000000 // Convert to millions

    // Vanna Exposure (volatility-spot sensitivity, can be positive or negative)
    const vannaBase = 0.008 * Math.exp(-moneyness * 8) * (1 + Math.sin(moneyness * 10) * 0.5)
    const vannaSign = strike > spotPrice ? 1 : -1 // Calls positive, puts negative vanna
    const vannaExp = (vannaSign * vannaBase * totalOI * spotPrice) / 1000000

    // Charm Exposure (time decay sensitivity, usually negative)
    const charmBase = -0.006 * Math.exp(-moneyness * 12) * (1 + Math.random() * 0.4)
    const charmExp = (charmBase * totalOI * spotPrice) / 1000000

    // Delta Exposure (directional exposure)
    let deltaBase
    if (strike < spotPrice) {
      // ITM calls, OTM puts
      deltaBase = 0.7 - moneyness * 2 // Calls have positive delta
    } else {
      // OTM calls, ITM puts
      deltaBase = -0.3 + moneyness * 1.5 // Puts have negative delta
    }
    const deltaExp = (deltaBase * totalOI * spotPrice) / 1000000

    // Add some realistic noise and correlations
    const noiseGamma = gammaExp * (1 + (Math.random() - 0.5) * 0.2)
    const noiseVanna = vannaExp * (1 + (Math.random() - 0.5) * 0.3)
    const noiseCharm = charmExp * (1 + (Math.random() - 0.5) * 0.25)
    const noiseDelta = deltaExp * (1 + (Math.random() - 0.5) * 0.15)

    strikes.push(strike)
    gammaExposure.push(noiseGamma)
    vannaExposure.push(noiseVanna)
    charmExposure.push(noiseCharm)
    deltaExposure.push(noiseDelta)
    totalExposure.push(Math.abs(noiseGamma) + Math.abs(noiseVanna) + Math.abs(noiseCharm) + Math.abs(noiseDelta))
    openInterest.push(totalOI)
    distanceFromSpot.push((((strike - spotPrice) / spotPrice) * 100).toFixed(2))
  }

  return {
    strikes,
    gammaExposure,
    vannaExposure,
    charmExposure,
    deltaExposure,
    totalExposure,
    openInterest,
    distanceFromSpot,
    spotPrice,
    maxGamma: Math.max(...gammaExposure),
    minGamma: Math.min(...gammaExposure),
    maxVanna: Math.max(...vannaExposure),
    minVanna: Math.min(...vannaExposure),
    maxCharm: Math.max(...charmExposure),
    minCharm: Math.min(...charmExposure),
    maxDelta: Math.max(...deltaExposure),
    minDelta: Math.min(...deltaExposure),
    maxTotal: Math.max(...totalExposure),
  }
}

export function GreekExposuresByStrike() {
  const chartRef = useRef<HTMLDivElement>(null)
  const { selectedTickers, selectedExpiry, contractType } = useFilters()
  const data = generateGreekExposureData()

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
          x: data.strikes,
          y: data.gammaExposure,
          type: "scatter" as const,
          mode: "lines+markers" as const,
          name: "Gamma Exposure",
          line: {
            color: "rgba(34, 197, 94, 0.9)", // Green
            width: 3,
          },
          marker: {
            color: "rgba(34, 197, 94, 0.8)",
            size: 6,
          },
          hovertemplate:
            "<b style='color: #1f2937'>Strike:</b> <span style='color: #1f2937'>%{x}</span><br>" +
            "<b style='color: #1f2937'>Gamma Exposure:</b> <span style='color: #1f2937'>$%{y:.1f}M</span><br>" +
            "<b style='color: #1f2937'>Open Interest:</b> <span style='color: #1f2937'>%{customdata[0]:,}</span><br>" +
            "<b style='color: #1f2937'>Distance from Spot:</b> <span style='color: #1f2937'>%{customdata[1]}%</span><br>" +
            "<extra></extra>",
          customdata: data.strikes.map((_, i) => [data.openInterest[i], data.distanceFromSpot[i]]),
        },
        {
          x: data.strikes,
          y: data.vannaExposure,
          type: "scatter" as const,
          mode: "lines+markers" as const,
          name: "Vanna Exposure",
          line: {
            color: "rgba(168, 85, 247, 0.9)", // Purple
            width: 3,
          },
          marker: {
            color: "rgba(168, 85, 247, 0.8)",
            size: 6,
          },
          hovertemplate:
            "<b style='color: #1f2937'>Strike:</b> <span style='color: #1f2937'>%{x}</span><br>" +
            "<b style='color: #1f2937'>Vanna Exposure:</b> <span style='color: #1f2937'>$%{y:.1f}M</span><br>" +
            "<b style='color: #1f2937'>Open Interest:</b> <span style='color: #1f2937'>%{customdata[0]:,}</span><br>" +
            "<b style='color: #1f2937'>Distance from Spot:</b> <span style='color: #1f2937'>%{customdata[1]}%</span><br>" +
            "<extra></extra>",
          customdata: data.strikes.map((_, i) => [data.openInterest[i], data.distanceFromSpot[i]]),
        },
        {
          x: data.strikes,
          y: data.charmExposure,
          type: "scatter" as const,
          mode: "lines+markers" as const,
          name: "Charm Exposure",
          line: {
            color: "rgba(239, 68, 68, 0.9)", // Red
            width: 3,
          },
          marker: {
            color: "rgba(239, 68, 68, 0.8)",
            size: 6,
          },
          hovertemplate:
            "<b style='color: #1f2937'>Strike:</b> <span style='color: #1f2937'>%{x}</span><br>" +
            "<b style='color: #1f2937'>Charm Exposure:</b> <span style='color: #1f2937'>$%{y:.1f}M</span><br>" +
            "<b style='color: #1f2937'>Open Interest:</b> <span style='color: #1f2937'>%{customdata[0]:,}</span><br>" +
            "<b style='color: #1f2937'>Distance from Spot:</b> <span style='color: #1f2937'>%{customdata[1]}%</span><br>" +
            "<extra></extra>",
          customdata: data.strikes.map((_, i) => [data.openInterest[i], data.distanceFromSpot[i]]),
        },
        {
          x: data.strikes,
          y: data.deltaExposure,
          type: "scatter" as const,
          mode: "lines+markers" as const,
          name: "Delta Exposure",
          line: {
            color: "rgba(59, 130, 246, 0.9)", // Blue
            width: 3,
          },
          marker: {
            color: "rgba(59, 130, 246, 0.8)",
            size: 6,
          },
          hovertemplate:
            "<b style='color: #1f2937'>Strike:</b> <span style='color: #1f2937'>%{x}</span><br>" +
            "<b style='color: #1f2937'>Delta Exposure:</b> <span style='color: #1f2937'>$%{y:.1f}M</span><br>" +
            "<b style='color: #1f2937'>Open Interest:</b> <span style='color: #1f2937'>%{customdata[0]:,}</span><br>" +
            "<b style='color: #1f2937'>Distance from Spot:</b> <span style='color: #1f2937'>%{customdata[1]}%</span><br>" +
            "<extra></extra>",
          customdata: data.strikes.map((_, i) => [data.openInterest[i], data.distanceFromSpot[i]]),
        },
      ]

      // Find key levels
      const maxGammaStrike = data.strikes[data.gammaExposure.indexOf(data.maxGamma)]
      const maxVannaStrike = data.strikes[data.vannaExposure.indexOf(data.maxVanna)]
      const maxTotalStrike = data.strikes[data.totalExposure.indexOf(data.maxTotal)]

      // Find zero crossings for each Greek
      const gammaZeroCrossings = []
      const vannaZeroCrossings = []
      const deltaZeroCrossings = []

      for (let i = 1; i < data.gammaExposure.length; i++) {
        if (
          (data.gammaExposure[i - 1] < 0 && data.gammaExposure[i] > 0) ||
          (data.gammaExposure[i - 1] > 0 && data.gammaExposure[i] < 0)
        ) {
          gammaZeroCrossings.push(data.strikes[i])
        }
        if (
          (data.vannaExposure[i - 1] < 0 && data.vannaExposure[i] > 0) ||
          (data.vannaExposure[i - 1] > 0 && data.vannaExposure[i] < 0)
        ) {
          vannaZeroCrossings.push(data.strikes[i])
        }
        if (
          (data.deltaExposure[i - 1] < 0 && data.deltaExposure[i] > 0) ||
          (data.deltaExposure[i - 1] > 0 && data.deltaExposure[i] < 0)
        ) {
          deltaZeroCrossings.push(data.strikes[i])
        }
      }

      const layout = {
        title: {
          text: "Greek Exposures by Strike Price",
          font: { size: 16, color: "#e5e7eb" },
        },
        xaxis: {
          title: "Strike Price",
          tickformat: ",",
          gridcolor: "rgba(156, 163, 175, 0.3)",
          showgrid: true,
          titlefont: { color: "#e5e7eb" },
          tickfont: { color: "#e5e7eb" },
        },
        yaxis: {
          title: "Exposure Value ($M)",
          gridcolor: "rgba(156, 163, 175, 0.3)",
          showgrid: true,
          titlefont: { color: "#e5e7eb" },
          tickfont: { color: "#e5e7eb" },
          zeroline: true,
          zerolinecolor: "rgba(156, 163, 175, 0.7)",
          zerolinewidth: 2,
        },
        hovermode: "x unified",
        plot_bgcolor: "rgba(0,0,0,0)",
        paper_bgcolor: "rgba(0,0,0,0)",
        font: { family: "Inter, sans-serif", size: 12, color: "#e5e7eb" },
        margin: { l: 70, r: 40, t: 60, b: 60 },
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
          // Spot price line
          {
            type: "line",
            x0: data.spotPrice,
            y0: Math.min(data.minGamma, data.minVanna, data.minCharm, data.minDelta) * 1.1,
            x1: data.spotPrice,
            y1: Math.max(data.maxGamma, data.maxVanna, data.maxCharm, data.maxDelta) * 1.1,
            line: {
              color: "rgba(255, 255, 255, 0.8)",
              width: 3,
              dash: "dash",
            },
          },
          // Zero line emphasis
          {
            type: "line",
            x0: Math.min(...data.strikes),
            y0: 0,
            x1: Math.max(...data.strikes),
            y1: 0,
            line: {
              color: "rgba(156, 163, 175, 0.8)",
              width: 2,
            },
          },
          // Highlight high exposure zones
          ...data.strikes
            .filter((_, i) => data.totalExposure[i] > data.maxTotal * 0.7)
            .slice(0, 3)
            .map((strike) => ({
              type: "rect",
              x0: strike - 12.5,
              y0: Math.min(data.minGamma, data.minVanna, data.minCharm, data.minDelta) * 1.1,
              x1: strike + 12.5,
              y1: Math.max(data.maxGamma, data.maxVanna, data.maxCharm, data.maxDelta) * 1.1,
              fillcolor: "rgba(255, 193, 7, 0.1)",
              line: { width: 0 },
            })),
        ],
        annotations: [
          // Spot price annotation
          {
            x: data.spotPrice,
            y: Math.max(data.maxGamma, data.maxVanna, data.maxCharm, data.maxDelta) * 1.05,
            text: `Spot: ${data.spotPrice.toFixed(2)}`,
            showarrow: true,
            arrowhead: 2,
            arrowsize: 1,
            arrowwidth: 2,
            arrowcolor: "rgba(255, 255, 255, 0.8)",
            font: { color: "#000000", size: 12 },
            bgcolor: "rgba(255, 255, 255, 0.95)",
            bordercolor: "rgba(255, 255, 255, 0.8)",
            borderwidth: 1,
          },
          // Max gamma annotation
          {
            x: maxGammaStrike,
            y: data.maxGamma * 1.1,
            text: `Max Gamma<br>${maxGammaStrike}`,
            showarrow: true,
            arrowhead: 2,
            arrowsize: 1,
            arrowwidth: 2,
            arrowcolor: "rgba(34, 197, 94, 0.8)",
            font: { color: "#000000", size: 10 },
            bgcolor: "rgba(255, 255, 255, 0.95)",
            bordercolor: "rgba(34, 197, 94, 0.8)",
            borderwidth: 1,
          },
          // Max total exposure annotation
          {
            x: maxTotalStrike,
            y: Math.max(data.maxGamma, data.maxVanna, data.maxCharm, data.maxDelta) * 0.9,
            text: `Max Total<br>Exposure`,
            showarrow: true,
            arrowhead: 2,
            arrowsize: 1,
            arrowwidth: 2,
            arrowcolor: "rgba(255, 193, 7, 0.8)",
            font: { color: "#000000", size: 10 },
            bgcolor: "rgba(255, 255, 255, 0.95)",
            bordercolor: "rgba(255, 193, 7, 0.8)",
            borderwidth: 1,
          },
          // Zero crossing annotations (first few)
          ...gammaZeroCrossings.slice(0, 2).map((strike, index) => ({
            x: strike,
            y: 0,
            text: "Γ=0",
            showarrow: true,
            arrowhead: 2,
            arrowsize: 0.8,
            arrowwidth: 1,
            arrowcolor: "rgba(34, 197, 94, 0.6)",
            font: { color: "#000000", size: 8 },
            bgcolor: "rgba(255, 255, 255, 0.9)",
            bordercolor: "rgba(34, 197, 94, 0.6)",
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
          filename: "greek_exposures_by_strike",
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
  const maxGammaStrike = data.strikes[data.gammaExposure.indexOf(data.maxGamma)]
  const maxVannaStrike = data.strikes[data.vannaExposure.indexOf(data.maxVanna)]
  const maxTotalStrike = data.strikes[data.totalExposure.indexOf(data.maxTotal)]
  const netGammaExposure = data.gammaExposure.reduce((sum, val) => sum + val, 0)
  const netVannaExposure = data.vannaExposure.reduce((sum, val) => sum + val, 0)
  const netCharmExposure = data.charmExposure.reduce((sum, val) => sum + val, 0)
  const netDeltaExposure = data.deltaExposure.reduce((sum, val) => sum + val, 0)

  return (
    <Card>
      <CardHeader>
        <CardTitle>Greek Exposures by Strike</CardTitle>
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
              <div className="text-2xl font-bold text-green-600">{maxGammaStrike}</div>
              <div className="text-sm text-gray-300">Max Gamma Strike</div>
              <div className="text-xs text-gray-400">${data.maxGamma.toFixed(1)}M exposure</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-purple-600">{maxVannaStrike}</div>
              <div className="text-sm text-gray-300">Max Vanna Strike</div>
              <div className="text-xs text-gray-400">${data.maxVanna.toFixed(1)}M exposure</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-yellow-600">{maxTotalStrike}</div>
              <div className="text-sm text-gray-300">Max Total Exposure</div>
              <div className="text-xs text-gray-400">${data.maxTotal.toFixed(1)}M combined</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-white">{data.spotPrice.toFixed(2)}</div>
              <div className="text-sm text-gray-300">Current Spot</div>
              <div className="text-xs text-gray-400">
                {(((maxTotalStrike - data.spotPrice) / data.spotPrice) * 100).toFixed(1)}% to max
              </div>
            </div>
          </div>

          {/* Chart */}
          <div ref={chartRef} style={{ width: "100%", height: "500px" }} />

          {/* Chart Description */}
          <div className="text-sm text-gray-300 space-y-2">
            <p>
              <strong>Greek Exposures by Strike Analysis:</strong> This multi-line chart shows dealer risk exposures
              (Gamma, Vanna, Charm, Delta) at each strike price. Highest exposures indicate potential pin or breakout
              levels where significant hedging flows may occur.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <strong>Greek Definitions:</strong>
                <ul className="list-disc list-inside mt-1 space-y-1 text-gray-300">
                  <li>
                    <span className="text-green-400">Gamma (Γ):</span> Rate of delta change, hedging pressure
                  </li>
                  <li>
                    <span className="text-purple-400">Vanna (V):</span> Delta sensitivity to volatility changes
                  </li>
                  <li>
                    <span className="text-red-400">Charm (C):</span> Delta decay over time (theta effect)
                  </li>
                  <li>
                    <span className="text-blue-400">Delta (Δ):</span> Directional exposure to price moves
                  </li>
                </ul>
              </div>
              <div>
                <strong>Trading Implications:</strong>
                <ul className="list-disc list-inside mt-1 space-y-1 text-gray-300">
                  <li>High gamma = potential pin risk at strike</li>
                  <li>Positive vanna = vol up helps calls, hurts puts</li>
                  <li>Negative charm = time decay hurts position</li>
                  <li>Large delta = significant directional exposure</li>
                  <li>Zero crossings = neutral hedging points</li>
                </ul>
              </div>
            </div>
          </div>

          {/* Greek Analysis Tables */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Net Greek Exposures</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex justify-between">
                    <span className="text-gray-300">Net Gamma:</span>
                    <span className={`font-medium ${netGammaExposure >= 0 ? "text-green-400" : "text-red-400"}`}>
                      ${netGammaExposure.toFixed(1)}M
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-300">Net Vanna:</span>
                    <span className={`font-medium ${netVannaExposure >= 0 ? "text-purple-400" : "text-red-400"}`}>
                      ${netVannaExposure.toFixed(1)}M
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-300">Net Charm:</span>
                    <span className={`font-medium ${netCharmExposure >= 0 ? "text-green-400" : "text-red-400"}`}>
                      ${netCharmExposure.toFixed(1)}M
                    </span>
                  </div>
                  <div className="flex justify-between border-t pt-2">
                    <span className="text-gray-300">Net Delta:</span>
                    <span className={`font-medium ${netDeltaExposure >= 0 ? "text-blue-400" : "text-red-400"}`}>
                      ${netDeltaExposure.toFixed(1)}M
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-300">Total Absolute:</span>
                    <span className="font-medium text-white">
                      $
                      {(
                        Math.abs(netGammaExposure) +
                        Math.abs(netVannaExposure) +
                        Math.abs(netCharmExposure) +
                        Math.abs(netDeltaExposure)
                      ).toFixed(1)}
                      M
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">Key Risk Levels</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex justify-between">
                    <span className="text-gray-300">Gamma Peak:</span>
                    <span className="font-medium text-green-400">
                      {maxGammaStrike} (${data.maxGamma.toFixed(1)}M)
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-300">Vanna Peak:</span>
                    <span className="font-medium text-purple-400">
                      {maxVannaStrike} (${data.maxVanna.toFixed(1)}M)
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-300">Charm Extreme:</span>
                    <span className="font-medium text-red-400">
                      {data.strikes[data.charmExposure.indexOf(data.minCharm)]} (${data.minCharm.toFixed(1)}M)
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-300">Delta Extreme:</span>
                    <span className="font-medium text-blue-400">
                      {data.strikes[data.deltaExposure.indexOf(data.maxDelta)]} (${data.maxDelta.toFixed(1)}M)
                    </span>
                  </div>
                  <div className="flex justify-between border-t pt-2">
                    <span className="text-gray-300">Risk Concentration:</span>
                    <span className="font-medium text-white">
                      {((data.maxTotal / data.totalExposure.reduce((sum, val) => sum + val, 0)) * 100).toFixed(1)}%
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Strike Analysis */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Strike-Level Risk Analysis</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {data.strikes
                  .map((strike, i) => ({
                    strike,
                    total: data.totalExposure[i],
                    gamma: data.gammaExposure[i],
                    vanna: data.vannaExposure[i],
                    charm: data.charmExposure[i],
                    delta: data.deltaExposure[i],
                    oi: data.openInterest[i],
                  }))
                  .sort((a, b) => b.total - a.total)
                  .slice(0, 6)
                  .map((item, index) => (
                    <div key={item.strike} className="p-3 bg-muted/20 rounded-lg">
                      <div className="font-medium text-white mb-2">
                        Strike {item.strike}
                        {item.strike === data.spotPrice && <span className="text-yellow-400 ml-1">(ATM)</span>}
                      </div>
                      <div className="space-y-1 text-xs">
                        <div className="flex justify-between">
                          <span className="text-green-400">Gamma:</span>
                          <span className="text-white">${item.gamma.toFixed(1)}M</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-purple-400">Vanna:</span>
                          <span className="text-white">${item.vanna.toFixed(1)}M</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-red-400">Charm:</span>
                          <span className="text-white">${item.charm.toFixed(1)}M</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-blue-400">Delta:</span>
                          <span className="text-white">${item.delta.toFixed(1)}M</span>
                        </div>
                        <div className="flex justify-between border-t pt-1">
                          <span className="text-gray-300">OI:</span>
                          <span className="text-white">{item.oi.toLocaleString()}</span>
                        </div>
                      </div>
                    </div>
                  ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </CardContent>
    </Card>
  )
}
