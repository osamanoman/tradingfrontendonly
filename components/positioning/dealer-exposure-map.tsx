"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { useEffect, useRef } from "react"
import { useFilters } from "@/components/filters/page-filters"

// Generate realistic combined dealer exposure data
const generateDealerExposureData = (spotPrice = 4967.23) => {
  const strikes = []
  const gexExposure = [] // Gamma Exposure
  const vexExposure = [] // Vanna Exposure
  const chexExposure = [] // Charm Exposure
  const combinedExposure = []
  const netExposure = []
  const riskScore = []
  const openInterest = []
  const distanceFromSpot = []

  // Generate strikes around spot price (±12%)
  const minStrike = Math.floor((spotPrice * 0.88) / 25) * 25
  const maxStrike = Math.ceil((spotPrice * 1.12) / 25) * 25

  for (let strike = minStrike; strike <= maxStrike; strike += 25) {
    const distanceToSpot = (strike - spotPrice) / spotPrice
    const moneyness = Math.abs(distanceToSpot)

    // Realistic OI distribution (higher near ATM)
    const totalOI = Math.max(200, Math.floor(25000 * Math.exp(-moneyness * 7) * (1 + Math.random() * 0.3)))

    // GEX (Gamma Exposure) - highest near ATM, always positive for dealers
    const gexBase = 0.015 * Math.exp(-moneyness * 12) * (1 + Math.random() * 0.25)
    const gexValue = (gexBase * totalOI * Math.pow(spotPrice, 2)) / 1000000

    // VEX (Vanna Exposure) - volatility-spot sensitivity, can be positive or negative
    const vexBase = 0.01 * Math.exp(-moneyness * 9) * (1 + Math.sin(moneyness * 15) * 0.4)
    // Calls typically have positive vanna, puts negative vanna
    const vexSign = strike > spotPrice ? 1 : -0.8 // Slight asymmetry
    const vexValue = (vexSign * vexBase * totalOI * spotPrice) / 1000000

    // CHEX (Charm Exposure) - time decay effect on delta, usually negative
    const chexBase = -0.008 * Math.exp(-moneyness * 10) * (1 + Math.random() * 0.35)
    // Add some positive charm for deep ITM options
    const chexAdjustment = moneyness > 0.1 ? 1 : 1 + distanceToSpot * 0.5
    const chexValue = (chexBase * chexAdjustment * totalOI * spotPrice) / 1000000

    // Combined exposure (absolute values to show total risk)
    const combinedValue = Math.abs(gexValue) + Math.abs(vexValue) + Math.abs(chexValue)

    // Net exposure (signed values to show directional bias)
    const netValue = gexValue + vexValue + chexValue

    // Risk score (0-100) based on exposure concentration and proximity to spot
    const proximityFactor = Math.exp(-moneyness * 8)
    const exposureFactor = combinedValue / 50 // Normalize to reasonable scale
    const riskScoreValue = Math.min(100, proximityFactor * exposureFactor * 100)

    strikes.push(strike)
    gexExposure.push(gexValue)
    vexExposure.push(vexValue)
    chexExposure.push(chexValue)
    combinedExposure.push(combinedValue)
    netExposure.push(netValue)
    riskScore.push(riskScoreValue)
    openInterest.push(totalOI)
    distanceFromSpot.push((((strike - spotPrice) / spotPrice) * 100).toFixed(2))
  }

  return {
    strikes,
    gexExposure,
    vexExposure,
    chexExposure,
    combinedExposure,
    netExposure,
    riskScore,
    openInterest,
    distanceFromSpot,
    spotPrice,
    maxGEX: Math.max(...gexExposure),
    maxVEX: Math.max(...vexExposure.map(Math.abs)),
    maxCHEX: Math.max(...chexExposure.map(Math.abs)),
    maxCombined: Math.max(...combinedExposure),
    maxRisk: Math.max(...riskScore),
    totalGEX: gexExposure.reduce((sum, val) => sum + val, 0),
    totalVEX: vexExposure.reduce((sum, val) => sum + val, 0),
    totalCHEX: chexExposure.reduce((sum, val) => sum + val, 0),
  }
}

export function DealerExposureMap() {
  const chartRef = useRef<HTMLDivElement>(null)
  const { selectedTickers, selectedExpiry, contractType } = useFilters()
  const data = generateDealerExposureData()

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
        // Combined exposure as bars (background)
        {
          x: data.strikes,
          y: data.combinedExposure,
          type: "bar" as const,
          name: "Combined Exposure",
          marker: {
            color: data.riskScore.map(
              (score) => `rgba(${Math.floor((255 * score) / 100)}, ${Math.floor(200 * (1 - score / 100))}, 50, 0.6)`,
            ),
            line: {
              color: "rgba(255, 255, 255, 0.3)",
              width: 1,
            },
          },
          hovertemplate:
            "<b style='color: #1f2937'>Strike:</b> <span style='color: #1f2937'>%{x}</span><br>" +
            "<b style='color: #1f2937'>Combined Exposure:</b> <span style='color: #1f2937'>$%{y:.1f}M</span><br>" +
            "<b style='color: #1f2937'>Risk Score:</b> <span style='color: #1f2937'>%{customdata[0]:.0f}/100</span><br>" +
            "<b style='color: #1f2937'>Open Interest:</b> <span style='color: #1f2937'>%{customdata[1]:,}</span><br>" +
            "<extra></extra>",
          customdata: data.strikes.map((_, i) => [data.riskScore[i], data.openInterest[i]]),
        },
        // GEX line overlay
        {
          x: data.strikes,
          y: data.gexExposure,
          type: "scatter" as const,
          mode: "lines+markers" as const,
          name: "GEX (Gamma)",
          line: {
            color: "rgba(34, 197, 94, 0.9)", // Green
            width: 4,
          },
          marker: {
            color: "rgba(34, 197, 94, 1)",
            size: 8,
            symbol: "circle",
          },
          hovertemplate:
            "<b style='color: #1f2937'>Strike:</b> <span style='color: #1f2937'>%{x}</span><br>" +
            "<b style='color: #1f2937'>GEX:</b> <span style='color: #1f2937'>$%{y:.1f}M</span><br>" +
            "<b style='color: #1f2937'>Distance from Spot:</b> <span style='color: #1f2937'>%{customdata}%</span><br>" +
            "<extra></extra>",
          customdata: data.distanceFromSpot,
        },
        // VEX line overlay
        {
          x: data.strikes,
          y: data.vexExposure,
          type: "scatter" as const,
          mode: "lines+markers" as const,
          name: "VEX (Vanna)",
          line: {
            color: "rgba(168, 85, 247, 0.9)", // Purple
            width: 4,
          },
          marker: {
            color: "rgba(168, 85, 247, 1)",
            size: 8,
            symbol: "diamond",
          },
          hovertemplate:
            "<b style='color: #1f2937'>Strike:</b> <span style='color: #1f2937'>%{x}</span><br>" +
            "<b style='color: #1f2937'>VEX:</b> <span style='color: #1f2937'>$%{y:.1f}M</span><br>" +
            "<b style='color: #1f2937'>Distance from Spot:</b> <span style='color: #1f2937'>%{customdata}%</span><br>" +
            "<extra></extra>",
          customdata: data.distanceFromSpot,
        },
        // CHEX line overlay
        {
          x: data.strikes,
          y: data.chexExposure,
          type: "scatter" as const,
          mode: "lines+markers" as const,
          name: "CHEX (Charm)",
          line: {
            color: "rgba(239, 68, 68, 0.9)", // Red
            width: 4,
          },
          marker: {
            color: "rgba(239, 68, 68, 1)",
            size: 8,
            symbol: "square",
          },
          hovertemplate:
            "<b style='color: #1f2937'>Strike:</b> <span style='color: #1f2937'>%{x}</span><br>" +
            "<b style='color: #1f2937'>CHEX:</b> <span style='color: #1f2937'>$%{y:.1f}M</span><br>" +
            "<b style='color: #1f2937'>Distance from Spot:</b> <span style='color: #1f2937'>%{customdata}%</span><br>" +
            "<extra></extra>",
          customdata: data.distanceFromSpot,
        },
        // Net exposure line (secondary axis)
        {
          x: data.strikes,
          y: data.netExposure,
          type: "scatter" as const,
          mode: "lines" as const,
          name: "Net Exposure",
          yaxis: "y2",
          line: {
            color: "rgba(59, 130, 246, 0.8)", // Blue
            width: 3,
            dash: "dot",
          },
          hovertemplate:
            "<b style='color: #1f2937'>Strike:</b> <span style='color: #1f2937'>%{x}</span><br>" +
            "<b style='color: #1f2937'>Net Exposure:</b> <span style='color: #1f2937'>$%{y:.1f}M</span><br>" +
            "<extra></extra>",
        },
      ]

      // Find key levels
      const maxCombinedStrike = data.strikes[data.combinedExposure.indexOf(data.maxCombined)]
      const maxGEXStrike = data.strikes[data.gexExposure.indexOf(data.maxGEX)]
      const maxRiskStrike = data.strikes[data.riskScore.indexOf(data.maxRisk)]

      // Find convergence zones (where multiple Greeks are significant)
      const convergenceZones = data.strikes.filter((_, i) => {
        const gexSignificant = data.gexExposure[i] > data.maxGEX * 0.6
        const vexSignificant = Math.abs(data.vexExposure[i]) > data.maxVEX * 0.6
        const chexSignificant = Math.abs(data.chexExposure[i]) > data.maxCHEX * 0.6
        return (
          (gexSignificant && vexSignificant) ||
          (gexSignificant && chexSignificant) ||
          (vexSignificant && chexSignificant)
        )
      })

      const layout = {
        title: {
          text: "Dealer Exposure Map: Combined GEX/VEX/CHEX Overlay",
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
          side: "left",
        },
        yaxis2: {
          title: "Net Exposure ($M)",
          titlefont: { color: "#3b82f6" },
          tickfont: { color: "#3b82f6" },
          overlaying: "y",
          side: "right",
          showgrid: false,
          zeroline: true,
          zerolinecolor: "rgba(59, 130, 246, 0.5)",
          zerolinewidth: 2,
        },
        hovermode: "x unified",
        plot_bgcolor: "rgba(0,0,0,0)",
        paper_bgcolor: "rgba(0,0,0,0)",
        font: { family: "Inter, sans-serif", size: 12, color: "#e5e7eb" },
        margin: { l: 70, r: 70, t: 60, b: 60 },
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
            y0: 0,
            x1: data.spotPrice,
            y1: data.maxCombined * 1.1,
            line: {
              color: "rgba(255, 255, 255, 0.9)",
              width: 4,
              dash: "dash",
            },
          },
          // Highlight convergence zones
          ...convergenceZones.slice(0, 3).map((strike) => ({
            type: "rect",
            x0: strike - 12.5,
            y0: 0,
            x1: strike + 12.5,
            y1: data.maxCombined * 1.1,
            fillcolor: "rgba(255, 193, 7, 0.15)",
            line: {
              color: "rgba(255, 193, 7, 0.6)",
              width: 2,
              dash: "dot",
            },
          })),
          // Risk zones (high combined exposure)
          ...data.strikes
            .filter((_, i) => data.riskScore[i] > 80)
            .slice(0, 2)
            .map((strike) => ({
              type: "rect",
              x0: strike - 12.5,
              y0: 0,
              x1: strike + 12.5,
              y1: data.maxCombined * 1.1,
              fillcolor: "rgba(239, 68, 68, 0.1)",
              line: { width: 0 },
            })),
        ],
        annotations: [
          // Spot price annotation
          {
            x: data.spotPrice,
            y: data.maxCombined * 1.05,
            text: `Spot: ${data.spotPrice.toFixed(2)}`,
            showarrow: true,
            arrowhead: 2,
            arrowsize: 1,
            arrowwidth: 2,
            arrowcolor: "rgba(255, 255, 255, 0.9)",
            font: { color: "#000000", size: 12 },
            bgcolor: "rgba(255, 255, 255, 0.95)",
            bordercolor: "rgba(255, 255, 255, 0.9)",
            borderwidth: 2,
          },
          // Max combined exposure annotation
          {
            x: maxCombinedStrike,
            y: data.maxCombined * 1.1,
            text: `Max Combined<br>Exposure<br>${maxCombinedStrike}`,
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
          // Max GEX annotation
          {
            x: maxGEXStrike,
            y: data.maxGEX * 1.15,
            text: `Max GEX<br>${maxGEXStrike}`,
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
          // Convergence zone annotations
          ...convergenceZones.slice(0, 2).map((strike, index) => ({
            x: strike,
            y: data.maxCombined * 0.8,
            text: `Convergence<br>Zone`,
            showarrow: true,
            arrowhead: 2,
            arrowsize: 0.8,
            arrowwidth: 1,
            arrowcolor: "rgba(255, 193, 7, 0.8)",
            font: { color: "#000000", size: 9 },
            bgcolor: "rgba(255, 255, 255, 0.9)",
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
          filename: "dealer_exposure_map",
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
  const maxCombinedStrike = data.strikes[data.combinedExposure.indexOf(data.maxCombined)]
  const maxGEXStrike = data.strikes[data.gexExposure.indexOf(data.maxGEX)]
  const maxRiskStrike = data.strikes[data.riskScore.indexOf(data.maxRisk)]
  const convergenceCount = data.strikes.filter((_, i) => {
    const gexSignificant = data.gexExposure[i] > data.maxGEX * 0.6
    const vexSignificant = Math.abs(data.vexExposure[i]) > data.maxVEX * 0.6
    const chexSignificant = Math.abs(data.chexExposure[i]) > data.maxCHEX * 0.6
    return (
      (gexSignificant && vexSignificant) || (gexSignificant && chexSignificant) || (vexSignificant && chexSignificant)
    )
  }).length

  return (
    <Card>
      <CardHeader>
        <CardTitle>Dealer Exposure Map</CardTitle>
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
              <div className="text-2xl font-bold text-yellow-600">{maxCombinedStrike}</div>
              <div className="text-sm text-gray-300">Max Combined Strike</div>
              <div className="text-xs text-gray-400">${data.maxCombined.toFixed(1)}M exposure</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-green-600">{maxGEXStrike}</div>
              <div className="text-sm text-gray-300">Max GEX Strike</div>
              <div className="text-xs text-gray-400">${data.maxGEX.toFixed(1)}M gamma</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-orange-600">{convergenceCount}</div>
              <div className="text-sm text-gray-300">Convergence Zones</div>
              <div className="text-xs text-gray-400">High conviction levels</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-red-600">{data.maxRisk.toFixed(0)}</div>
              <div className="text-sm text-gray-300">Max Risk Score</div>
              <div className="text-xs text-gray-400">at {maxRiskStrike}</div>
            </div>
          </div>

          {/* Chart */}
          <div ref={chartRef} style={{ width: "100%", height: "500px" }} />

          {/* Chart Description */}
          <div className="text-sm text-gray-300 space-y-2">
            <p>
              <strong>Dealer Exposure Map Analysis:</strong> This overlay chart combines gamma, vanna, and charm
              exposures to show combined dealer risk effects. Overlapping exposures indicate high conviction levels and
              potential significant market impact zones.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <strong>Visual Elements:</strong>
                <ul className="list-disc list-inside mt-1 space-y-1 text-gray-300">
                  <li>
                    <span className="text-yellow-400">Color-coded bars:</span> Combined exposure with risk intensity
                  </li>
                  <li>
                    <span className="text-green-400">Green line (●):</span> GEX - Gamma exposure
                  </li>
                  <li>
                    <span className="text-purple-400">Purple line (◆):</span> VEX - Vanna exposure
                  </li>
                  <li>
                    <span className="text-red-400">Red line (■):</span> CHEX - Charm exposure
                  </li>
                  <li>
                    <span className="text-blue-400">Blue dotted line:</span> Net exposure (right axis)
                  </li>
                  <li>
                    <span className="text-yellow-400">Yellow zones:</span> Convergence areas
                  </li>
                </ul>
              </div>
              <div>
                <strong>Trading Implications:</strong>
                <ul className="list-disc list-inside mt-1 space-y-1 text-gray-300">
                  <li>Convergence zones = high conviction/impact levels</li>
                  <li>Red bars = extreme risk concentration</li>
                  <li>Multiple Greek overlap = amplified effects</li>
                  <li>Net exposure = overall directional bias</li>
                  <li>High combined exposure = potential pin/breakout</li>
                </ul>
              </div>
            </div>
          </div>

          {/* Exposure Analysis Tables */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Total Exposure Breakdown</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex justify-between">
                    <span className="text-gray-300">Total GEX:</span>
                    <span className="font-medium text-green-400">${data.totalGEX.toFixed(1)}M</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-300">Total VEX:</span>
                    <span className={`font-medium ${data.totalVEX >= 0 ? "text-purple-400" : "text-red-400"}`}>
                      ${data.totalVEX.toFixed(1)}M
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-300">Total CHEX:</span>
                    <span className={`font-medium ${data.totalCHEX >= 0 ? "text-green-400" : "text-red-400"}`}>
                      ${data.totalCHEX.toFixed(1)}M
                    </span>
                  </div>
                  <div className="flex justify-between border-t pt-2">
                    <span className="text-gray-300">Net Combined:</span>
                    <span className="font-medium text-white">
                      ${(data.totalGEX + data.totalVEX + data.totalCHEX).toFixed(1)}M
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-300">Total Absolute:</span>
                    <span className="font-medium text-white">
                      ${data.combinedExposure.reduce((sum, val) => sum + val, 0).toFixed(1)}M
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">Risk Concentration</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex justify-between">
                    <span className="text-gray-300">Peak Combined:</span>
                    <span className="font-medium text-yellow-400">
                      {maxCombinedStrike} (${data.maxCombined.toFixed(1)}M)
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-300">Peak GEX:</span>
                    <span className="font-medium text-green-400">
                      {maxGEXStrike} (${data.maxGEX.toFixed(1)}M)
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-300">Peak VEX:</span>
                    <span className="font-medium text-purple-400">
                      {data.strikes[data.vexExposure.map(Math.abs).indexOf(data.maxVEX)]} (${data.maxVEX.toFixed(1)}M)
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-300">Peak CHEX:</span>
                    <span className="font-medium text-red-400">
                      {data.strikes[data.chexExposure.map(Math.abs).indexOf(data.maxCHEX)]} (${data.maxCHEX.toFixed(1)}
                      M)
                    </span>
                  </div>
                  <div className="flex justify-between border-t pt-2">
                    <span className="text-gray-300">Convergence Zones:</span>
                    <span className="font-medium text-white">{convergenceCount} strikes</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Top Risk Strikes */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Top Risk Strikes (Combined Exposure)</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {data.strikes
                  .map((strike, i) => ({
                    strike,
                    combined: data.combinedExposure[i],
                    gex: data.gexExposure[i],
                    vex: data.vexExposure[i],
                    chex: data.chexExposure[i],
                    risk: data.riskScore[i],
                    oi: data.openInterest[i],
                  }))
                  .sort((a, b) => b.combined - a.combined)
                  .slice(0, 6)
                  .map((item, index) => (
                    <div key={item.strike} className="p-3 bg-muted/20 rounded-lg">
                      <div className="font-medium text-white mb-2">
                        #{index + 1} Strike {item.strike}
                        {Math.abs(item.strike - data.spotPrice) < 25 && (
                          <span className="text-yellow-400 ml-1">(Near ATM)</span>
                        )}
                      </div>
                      <div className="space-y-1 text-xs">
                        <div className="flex justify-between">
                          <span className="text-yellow-400">Combined:</span>
                          <span className="text-white font-medium">${item.combined.toFixed(1)}M</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-green-400">GEX:</span>
                          <span className="text-white">${item.gex.toFixed(1)}M</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-purple-400">VEX:</span>
                          <span className="text-white">${item.vex.toFixed(1)}M</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-red-400">CHEX:</span>
                          <span className="text-white">${item.chex.toFixed(1)}M</span>
                        </div>
                        <div className="flex justify-between border-t pt-1">
                          <span className="text-gray-300">Risk Score:</span>
                          <span
                            className={`font-medium ${item.risk > 80 ? "text-red-400" : item.risk > 60 ? "text-yellow-400" : "text-green-400"}`}
                          >
                            {item.risk.toFixed(0)}/100
                          </span>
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
