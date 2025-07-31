"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { useEffect, useRef } from "react"

// Generate realistic OI heatmap data
const generateOIHeatmapData = (spotPrice = 4967.23) => {
  const strikes = []
  const expiryDates = ["2024-06-28", "2024-07-05", "2024-07-19", "2024-08-16", "2024-09-20", "2024-12-20"]
  const expiryLabels = ["Jun 28", "Jul 05", "Jul 19", "Aug 16", "Sep 20", "Dec 20"]

  // Generate strikes around spot price (±15%)
  const minStrike = Math.floor((spotPrice * 0.85) / 25) * 25
  const maxStrike = Math.ceil((spotPrice * 1.15) / 25) * 25

  for (let strike = minStrike; strike <= maxStrike; strike += 25) {
    strikes.push(strike)
  }

  // Generate OI data matrix [expiry][strike]
  const callOI = []
  const putOI = []
  const totalOI = []
  const callOIFlat = []
  const putOIFlat = []
  const totalOIFlat = []
  const strikeLabels = []
  const expiryLabelsFlat = []

  expiryDates.forEach((expiry, expiryIndex) => {
    const callOIRow = []
    const putOIRow = []
    const totalOIRow = []

    // Time to expiry effect (closer expiries have higher OI near ATM)
    const timeDecay = Math.exp(-expiryIndex * 0.3)

    strikes.forEach((strike) => {
      const distanceToSpot = Math.abs(strike - spotPrice) / spotPrice
      const moneyness = distanceToSpot

      // OI distribution: higher near ATM, decays with distance and time
      const baseCallOI = 25000 * Math.exp(-moneyness * 8) * timeDecay * (1 + Math.random() * 0.4)
      const basePutOI = 20000 * Math.exp(-moneyness * 6) * timeDecay * (1 + Math.random() * 0.4)

      // Add some skew - more put OI below spot, more call OI above spot
      const callMultiplier = strike > spotPrice ? 1.2 : 0.8
      const putMultiplier = strike < spotPrice ? 1.2 : 0.8

      const callOIValue = Math.max(50, Math.floor(baseCallOI * callMultiplier))
      const putOIValue = Math.max(50, Math.floor(basePutOI * putMultiplier))
      const totalOIValue = callOIValue + putOIValue

      callOIRow.push(callOIValue)
      putOIRow.push(putOIValue)
      totalOIRow.push(totalOIValue)

      // Flatten for Plotly
      callOIFlat.push(callOIValue)
      putOIFlat.push(putOIValue)
      totalOIFlat.push(totalOIValue)
      strikeLabels.push(strike)
      expiryLabelsFlat.push(expiryLabels[expiryIndex])
    })

    callOI.push(callOIRow)
    putOI.push(putOIRow)
    totalOI.push(totalOIRow)
  })

  return {
    strikes,
    expiryDates,
    expiryLabels,
    callOI,
    putOI,
    totalOI,
    callOIFlat,
    putOIFlat,
    totalOIFlat,
    strikeLabels,
    expiryLabelsFlat,
    spotPrice,
    maxOI: Math.max(...totalOIFlat),
    maxCallOI: Math.max(...callOIFlat),
    maxPutOI: Math.max(...putOIFlat),
  }
}

export function OpenInterestHeatmap() {
  const chartRef = useRef<HTMLDivElement>(null)
  const data = generateOIHeatmapData()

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

      const trace = {
        z: data.totalOI,
        x: data.strikes,
        y: data.expiryLabels,
        type: "heatmap" as const,
        colorscale: [
          [0, "rgba(15, 23, 42, 0.1)"], // Very dark blue/transparent for low values
          [0.1, "rgba(30, 58, 138, 0.3)"], // Dark blue
          [0.2, "rgba(59, 130, 246, 0.5)"], // Medium blue
          [0.3, "rgba(34, 197, 94, 0.6)"], // Green
          [0.5, "rgba(234, 179, 8, 0.8)"], // Yellow
          [0.7, "rgba(249, 115, 22, 0.9)"], // Orange
          [0.85, "rgba(239, 68, 68, 1.0)"], // Red
          [1.0, "rgba(220, 38, 127, 1.0)"], // Hot pink/magenta
        ],
        hovertemplate:
          "<b style='color: #1f2937'>Strike:</b> <span style='color: #1f2937'>%{x}</span><br>" +
          "<b style='color: #1f2937'>Expiry:</b> <span style='color: #1f2937'>%{y}</span><br>" +
          "<b style='color: #1f2937'>Total OI:</b> <span style='color: #1f2937'>%{z:,} contracts</span><br>" +
          "<b style='color: #1f2937'>Call OI:</b> <span style='color: #1f2937'>%{customdata[0]:,}</span><br>" +
          "<b style='color: #1f2937'>Put OI:</b> <span style='color: #1f2937'>%{customdata[1]:,}</span><br>" +
          "<extra></extra>",
        customdata: data.expiryLabels.map((_, expiryIndex) =>
          data.strikes.map((_, strikeIndex) => [
            data.callOI[expiryIndex][strikeIndex],
            data.putOI[expiryIndex][strikeIndex],
          ]),
        ),
        showscale: true,
        colorbar: {
          title: {
            text: "Open Interest<br>(Contracts)",
            font: { size: 12, color: "#e5e7eb" },
          },
          tickformat: ",",
          len: 0.8,
          tickfont: { color: "#e5e7eb" },
          outlinecolor: "#e5e7eb",
          outlinewidth: 1,
        },
      }

      // Find highest OI concentration
      let maxOIStrike = 0
      let maxOIExpiry = ""
      let maxOIValue = 0

      data.totalOI.forEach((row, expiryIndex) => {
        row.forEach((oi, strikeIndex) => {
          if (oi > maxOIValue) {
            maxOIValue = oi
            maxOIStrike = data.strikes[strikeIndex]
            maxOIExpiry = data.expiryLabels[expiryIndex]
          }
        })
      })

      const layout = {
        title: {
          text: "Open Interest Distribution by Strike & Expiry",
          font: { size: 16, color: "#e5e7eb" },
        },
        xaxis: {
          title: "Strike Price",
          tickformat: ",",
          gridcolor: "rgba(156, 163, 175, 0.3)",
          showgrid: true,
          side: "bottom",
          titlefont: { color: "#e5e7eb" },
          tickfont: { color: "#e5e7eb" },
        },
        yaxis: {
          title: "Expiration Date",
          gridcolor: "rgba(156, 163, 175, 0.3)",
          showgrid: true,
          titlefont: { color: "#e5e7eb" },
          tickfont: { color: "#e5e7eb" },
        },
        plot_bgcolor: "rgba(0,0,0,0)",
        paper_bgcolor: "rgba(0,0,0,0)",
        font: { family: "Inter, sans-serif", size: 12, color: "#e5e7eb" },
        margin: { l: 80, r: 100, t: 60, b: 60 },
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
            y0: -0.5,
            x1: data.spotPrice,
            y1: data.expiryLabels.length - 0.5,
            line: {
              color: "rgba(255, 255, 255, 0.9)", // White line for better contrast
              width: 4,
              dash: "dash",
            },
          },
        ],
        annotations: [
          // Spot price annotation
          {
            x: data.spotPrice,
            y: data.expiryLabels.length - 0.3,
            text: `Spot: ${data.spotPrice.toFixed(2)}`,
            showarrow: true,
            arrowhead: 2,
            arrowsize: 1,
            arrowwidth: 2,
            arrowcolor: "rgba(255, 255, 255, 0.9)",
            font: { color: "#000000", size: 12, family: "Inter, sans-serif" },
            bgcolor: "rgba(255, 255, 255, 0.95)",
            bordercolor: "rgba(255, 255, 255, 0.9)",
            borderwidth: 2,
          },
          // Max OI annotation
          {
            x: maxOIStrike,
            y: data.expiryLabels.indexOf(maxOIExpiry),
            text: `Max OI<br>${maxOIValue.toLocaleString()}`,
            showarrow: true,
            arrowhead: 2,
            arrowsize: 1,
            arrowwidth: 2,
            arrowcolor: "rgba(255, 255, 255, 0.9)",
            font: { color: "#000000", size: 11, family: "Inter, sans-serif" },
            bgcolor: "rgba(255, 255, 255, 0.95)",
            bordercolor: "rgba(255, 255, 255, 0.9)",
            borderwidth: 2,
          },
        ],
      }

      const config = {
        responsive: true,
        displayModeBar: true,
        modeBarButtonsToRemove: ["pan2d", "lasso2d", "select2d", "autoScale2d"],
        displaylogo: false,
        toImageButtonOptions: {
          format: "png",
          filename: "oi_heatmap",
          height: 500,
          width: 900,
          scale: 1,
        },
      }

      Plotly.newPlot(chartRef.current, [trace], layout, config)
    }

    renderChart()

    // Cleanup function
    return () => {
      if (chartRef.current && (window as any).Plotly) {
        ;(window as any).Plotly.purge(chartRef.current)
      }
    }
  }, [])

  // Find key metrics
  const maxOIStrike = data.strikes[data.totalOIFlat.indexOf(data.maxOI)]
  const maxOIExpiry = data.expiryLabelsFlat[data.totalOIFlat.indexOf(data.maxOI)]

  return (
    <Card>
      <CardHeader>
        <CardTitle>Open Interest Heatmap</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {/* Key Insights */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 p-4 bg-muted/30 rounded-lg">
            <div className="text-center">
              <div className="text-2xl font-bold text-red-600">{data.spotPrice.toFixed(2)}</div>
              <div className="text-sm text-gray-300">Current Spot Price</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-purple-600">{maxOIStrike}</div>
              <div className="text-sm text-gray-300">Max OI Strike</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-blue-600">{data.maxOI.toLocaleString()}</div>
              <div className="text-sm text-gray-300">Peak OI (Contracts)</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-green-600">{maxOIExpiry}</div>
              <div className="text-sm text-gray-300">Peak OI Expiry</div>
            </div>
          </div>

          {/* Chart */}
          <div ref={chartRef} style={{ width: "100%", height: "500px" }} />

          {/* Chart Description */}
          <div className="text-sm text-gray-300 space-y-2">
            <p>
              <strong>Open Interest Heatmap Analysis:</strong> This 2D heatmap shows the concentration of open interest
              across strike prices and expiration dates. Bright blue areas indicate high OI concentration and potential
              support/resistance levels.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <strong>Key Indicators:</strong>
                <ul className="list-disc list-inside mt-1 space-y-1 text-gray-300">
                  <li>
                    <span className="text-white">White dashed line:</span> Current spot price
                  </li>
                  <li>
                    <span className="text-white">White markers:</span> Key data points
                  </li>
                  <li>
                    <span className="text-blue-400">Blue to Green:</span> Low to medium OI
                  </li>
                  <li>
                    <span className="text-yellow-400">Yellow to Red:</span> High to maximum OI
                  </li>
                  <li>
                    <span className="text-pink-400">Hot Pink:</span> Extreme OI concentration
                  </li>
                </ul>
              </div>
              <div>
                <strong>Trading Implications:</strong>
                <ul className="list-disc list-inside mt-1 space-y-1 text-gray-300">
                  <li>High OI = potential support/resistance zones</li>
                  <li>OI walls = price magnet effects</li>
                  <li>Expiry concentration = roll risk dates</li>
                  <li>ATM clusters = high gamma/pin risk</li>
                </ul>
              </div>
            </div>
          </div>

          {/* OI Breakdown Table */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Top OI Concentrations</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {data.expiryLabels.slice(0, 3).map((expiry, index) => {
                    const expiryIndex = index
                    const maxStrikeIndex = data.totalOI[expiryIndex].indexOf(Math.max(...data.totalOI[expiryIndex]))
                    const maxStrike = data.strikes[maxStrikeIndex]
                    const maxOI = data.totalOI[expiryIndex][maxStrikeIndex]

                    return (
                      <div key={expiry} className="flex justify-between items-center p-2 bg-muted/20 rounded">
                        <div>
                          <div className="font-medium text-white">{expiry}</div>
                          <div className="text-sm text-gray-300">Strike: {maxStrike}</div>
                        </div>
                        <div className="text-right">
                          <div className="font-medium text-white">{maxOI.toLocaleString()}</div>
                          <div className="text-sm text-gray-300">contracts</div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">OI Distribution Summary</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex justify-between">
                    <span className="text-gray-300">Total Call OI:</span>
                    <span className="font-medium text-white">
                      {data.callOIFlat.reduce((a, b) => a + b, 0).toLocaleString()}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-300">Total Put OI:</span>
                    <span className="font-medium text-white">
                      {data.putOIFlat.reduce((a, b) => a + b, 0).toLocaleString()}
                    </span>
                  </div>
                  <div className="flex justify-between border-t pt-2">
                    <span className="text-gray-300">Total OI:</span>
                    <span className="font-medium text-white">
                      {data.totalOIFlat.reduce((a, b) => a + b, 0).toLocaleString()}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-300">Call/Put Ratio:</span>
                    <span className="font-medium text-white">
                      {(data.callOIFlat.reduce((a, b) => a + b, 0) / data.putOIFlat.reduce((a, b) => a + b, 0)).toFixed(
                        2,
                      )}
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
