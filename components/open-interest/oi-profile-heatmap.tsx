"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { useEffect, useRef, useState } from "react"
import { useFilters } from "@/components/filters/page-filters"
import { Download, Maximize2, TrendingUp, TrendingDown, Target, Zap } from "lucide-react"

// Generate realistic OI distribution data
const generateOIDistributionData = (spotPrice = 4967.23) => {
  const strikes = []
  const expiryDates = [
    { date: "2024-06-28", label: "Jun 28", dte: 0, isToday: true },
    { date: "2024-07-05", label: "Jul 05", dte: 7, isWeekly: true },
    { date: "2024-07-12", label: "Jul 12", dte: 14, isWeekly: true },
    { date: "2024-07-19", label: "Jul 19", dte: 21, isMonthly: true },
    { date: "2024-08-16", label: "Aug 16", dte: 49, isMonthly: true },
    { date: "2024-09-20", label: "Sep 20", dte: 84, isQuarterly: true },
    { date: "2024-12-20", label: "Dec 20", dte: 175, isQuarterly: true },
  ]

  // Generate strikes around spot price (±20%)
  const minStrike = Math.floor((spotPrice * 0.8) / 25) * 25
  const maxStrike = Math.ceil((spotPrice * 1.2) / 25) * 25

  for (let strike = minStrike; strike <= maxStrike; strike += 25) {
    strikes.push(strike)
  }

  // Generate OI data matrices
  const callOI = []
  const putOI = []
  const totalOI = []
  const callPutRatio = []
  const pinProbability = []
  const gammaExposure = []
  const dollarOI = []

  // Flatten arrays for Plotly
  const callOIFlat = []
  const putOIFlat = []
  const totalOIFlat = []
  const callPutRatioFlat = []
  const pinProbabilityFlat = []
  const gammaExposureFlat = []
  const dollarOIFlat = []
  const strikeLabels = []
  const expiryLabelsFlat = []
  const dteFlat = []
  const distanceFromSpotFlat = []

  expiryDates.forEach((expiry, expiryIndex) => {
    const callOIRow = []
    const putOIRow = []
    const totalOIRow = []
    const callPutRatioRow = []
    const pinProbabilityRow = []
    const gammaExposureRow = []
    const dollarOIRow = []

    // Time decay factor (closer expiries have higher OI concentration near ATM)
    const timeDecay = Math.exp(-expiry.dte / 45)
    const volatilityFactor = 1 + (expiry.dte / 100) * 0.3

    strikes.forEach((strike, strikeIndex) => {
      const distanceToSpot = (strike - spotPrice) / spotPrice
      const moneyness = Math.abs(distanceToSpot)

      // Base OI distribution - higher near ATM, decays with distance and time
      const atmFactor = Math.exp(-moneyness * 8) // Strong ATM concentration
      const timeFactor = timeDecay * (1 + volatilityFactor)

      // Add some randomness and clustering around key levels
      const roundNumberBoost = strike % 100 === 0 ? 1.5 : strike % 50 === 0 ? 1.2 : 1.0
      const randomFactor = 0.7 + Math.random() * 0.6

      // Call OI (higher for OTM calls, ITM calls)
      let callMultiplier = 1.0
      if (strike > spotPrice) {
        // OTM calls - popular for speculation
        callMultiplier = 1.3 + Math.exp(-moneyness * 5) * 0.5
      } else {
        // ITM calls - some hedging activity
        callMultiplier = 0.8 + Math.exp(-moneyness * 3) * 0.3
      }

      // Put OI (higher for OTM puts, ITM puts)
      let putMultiplier = 1.0
      if (strike < spotPrice) {
        // OTM puts - popular for hedging
        putMultiplier = 1.4 + Math.exp(-moneyness * 4) * 0.6
      } else {
        // ITM puts - less common
        putMultiplier = 0.7 + Math.exp(-moneyness * 6) * 0.2
      }

      // Calculate base OI values
      const baseOI = 30000 * atmFactor * timeFactor * roundNumberBoost * randomFactor

      const callOIValue = Math.max(100, Math.floor(baseOI * callMultiplier))
      const putOIValue = Math.max(100, Math.floor(baseOI * putMultiplier))
      const totalOIValue = callOIValue + putOIValue

      // Call/Put Ratio
      const cpRatio = callOIValue / putOIValue

      // Pin Probability (higher near ATM and round numbers)
      const pinProb = Math.min(95, 100 * Math.exp(-moneyness * 12) * roundNumberBoost * timeDecay + Math.random() * 10)

      // Gamma Exposure (simplified calculation)
      const gammaBase = 0.01 * Math.exp(-moneyness * 10)
      const gammaExp = (gammaBase * totalOIValue * Math.pow(spotPrice, 2)) / 1000000

      // Dollar OI (notional value)
      const dollarOIValue = (totalOIValue * strike * 100) / 1000000 // Convert to millions

      // Store in row arrays
      callOIRow.push(callOIValue)
      putOIRow.push(putOIValue)
      totalOIRow.push(totalOIValue)
      callPutRatioRow.push(cpRatio)
      pinProbabilityRow.push(pinProb)
      gammaExposureRow.push(gammaExp)
      dollarOIRow.push(dollarOIValue)

      // Store in flat arrays for Plotly
      callOIFlat.push(callOIValue)
      putOIFlat.push(putOIValue)
      totalOIFlat.push(totalOIValue)
      callPutRatioFlat.push(cpRatio)
      pinProbabilityFlat.push(pinProb)
      gammaExposureFlat.push(gammaExp)
      dollarOIFlat.push(dollarOIValue)
      strikeLabels.push(strike)
      expiryLabelsFlat.push(expiry.label)
      dteFlat.push(expiry.dte)
      distanceFromSpotFlat.push((distanceToSpot * 100).toFixed(2))
    })

    callOI.push(callOIRow)
    putOI.push(putOIRow)
    totalOI.push(totalOIRow)
    callPutRatio.push(callPutRatioRow)
    pinProbability.push(pinProbabilityRow)
    gammaExposure.push(gammaExposureRow)
    dollarOI.push(dollarOIRow)
  })

  // Find key metrics
  const maxOIIndex = totalOIFlat.indexOf(Math.max(...totalOIFlat))
  const maxOIStrike = strikeLabels[maxOIIndex]
  const maxOIExpiry = expiryLabelsFlat[maxOIIndex]
  const maxOIValue = Math.max(...totalOIFlat)

  const maxCallOI = Math.max(...callOIFlat)
  const maxPutOI = Math.max(...putOIFlat)
  const maxGammaExp = Math.max(...gammaExposureFlat)
  const maxDollarOI = Math.max(...dollarOIFlat)

  // Find OI walls (strikes with exceptionally high OI)
  const oiWalls = []
  const avgOI = totalOIFlat.reduce((sum, val) => sum + val, 0) / totalOIFlat.length

  strikes.forEach((strike, index) => {
    expiryDates.forEach((expiry, expiryIndex) => {
      const flatIndex = expiryIndex * strikes.length + index
      if (totalOIFlat[flatIndex] > avgOI * 2.5) {
        oiWalls.push({
          strike,
          expiry: expiry.label,
          oi: totalOIFlat[flatIndex],
          pinProb: pinProbabilityFlat[flatIndex],
        })
      }
    })
  })

  return {
    strikes,
    expiryDates,
    expiryLabels: expiryDates.map((e) => e.label),
    callOI,
    putOI,
    totalOI,
    callPutRatio,
    pinProbability,
    gammaExposure,
    dollarOI,
    callOIFlat,
    putOIFlat,
    totalOIFlat,
    callPutRatioFlat,
    pinProbabilityFlat,
    gammaExposureFlat,
    dollarOIFlat,
    strikeLabels,
    expiryLabelsFlat,
    dteFlat,
    distanceFromSpotFlat,
    spotPrice,
    maxOIStrike,
    maxOIExpiry,
    maxOIValue,
    maxCallOI,
    maxPutOI,
    maxGammaExp,
    maxDollarOI,
    oiWalls: oiWalls.sort((a, b) => b.oi - a.oi).slice(0, 5),
    totalCallOI: callOIFlat.reduce((sum, val) => sum + val, 0),
    totalPutOI: putOIFlat.reduce((sum, val) => sum + val, 0),
    totalDollarOI: dollarOIFlat.reduce((sum, val) => sum + val, 0),
    avgCallPutRatio: callPutRatioFlat.reduce((sum, val) => sum + val, 0) / callPutRatioFlat.length,
  }
}

export function OIProfileHeatmap() {
  const chartRef = useRef<HTMLDivElement>(null)
  const { selectedTickers, selectedExpiry, contractType } = useFilters()
  const [viewMode, setViewMode] = useState<"total" | "calls" | "puts" | "ratio" | "gamma">("total")
  const [showPinLevels, setShowPinLevels] = useState(true)
  const [isFullscreen, setIsFullscreen] = useState(false)

  const data = generateOIDistributionData()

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

      // Select data based on view mode
      let zData, colorscale, title, zmin, zmax, colorbarTitle

      switch (viewMode) {
        case "calls":
          zData = data.callOI
          colorscale = [
            [0, "rgba(15, 23, 42, 0.1)"],
            [0.2, "rgba(34, 197, 94, 0.3)"],
            [0.4, "rgba(34, 197, 94, 0.5)"],
            [0.6, "rgba(34, 197, 94, 0.7)"],
            [0.8, "rgba(34, 197, 94, 0.9)"],
            [1.0, "rgba(34, 197, 94, 1.0)"],
          ]
          title = "Call Open Interest Distribution"
          colorbarTitle = "Call OI<br>(Contracts)"
          zmin = 0
          zmax = data.maxCallOI
          break

        case "puts":
          zData = data.putOI
          colorscale = [
            [0, "rgba(15, 23, 42, 0.1)"],
            [0.2, "rgba(239, 68, 68, 0.3)"],
            [0.4, "rgba(239, 68, 68, 0.5)"],
            [0.6, "rgba(239, 68, 68, 0.7)"],
            [0.8, "rgba(239, 68, 68, 0.9)"],
            [1.0, "rgba(239, 68, 68, 1.0)"],
          ]
          title = "Put Open Interest Distribution"
          colorbarTitle = "Put OI<br>(Contracts)"
          zmin = 0
          zmax = data.maxPutOI
          break

        case "ratio":
          zData = data.callPutRatio
          colorscale = [
            [0, "rgba(239, 68, 68, 1.0)"], // Red for put-heavy
            [0.3, "rgba(239, 68, 68, 0.5)"],
            [0.5, "rgba(156, 163, 175, 0.3)"], // Gray for balanced
            [0.7, "rgba(34, 197, 94, 0.5)"],
            [1.0, "rgba(34, 197, 94, 1.0)"], // Green for call-heavy
          ]
          title = "Call/Put Ratio Distribution"
          colorbarTitle = "C/P Ratio"
          zmin = 0
          zmax = Math.max(...data.callPutRatioFlat)
          break

        case "gamma":
          zData = data.gammaExposure
          colorscale = [
            [0, "rgba(15, 23, 42, 0.1)"],
            [0.2, "rgba(168, 85, 247, 0.3)"],
            [0.4, "rgba(168, 85, 247, 0.5)"],
            [0.6, "rgba(168, 85, 247, 0.7)"],
            [0.8, "rgba(168, 85, 247, 0.9)"],
            [1.0, "rgba(168, 85, 247, 1.0)"],
          ]
          title = "Gamma Exposure Distribution"
          colorbarTitle = "Gamma Exp<br>($M)"
          zmin = 0
          zmax = data.maxGammaExp
          break

        default: // total
          zData = data.totalOI
          colorscale = [
            [0, "rgba(15, 23, 42, 0.1)"],
            [0.1, "rgba(30, 58, 138, 0.3)"],
            [0.2, "rgba(59, 130, 246, 0.4)"],
            [0.3, "rgba(34, 197, 94, 0.5)"],
            [0.5, "rgba(234, 179, 8, 0.7)"],
            [0.7, "rgba(249, 115, 22, 0.8)"],
            [0.85, "rgba(239, 68, 68, 0.9)"],
            [1.0, "rgba(220, 38, 127, 1.0)"],
          ]
          title = "Total Open Interest Distribution"
          colorbarTitle = "Total OI<br>(Contracts)"
          zmin = 0
          zmax = data.maxOIValue
          break
      }

      const trace = {
        z: zData,
        x: data.strikes,
        y: data.expiryLabels,
        type: "heatmap" as const,
        colorscale: colorscale,
        zmin: zmin,
        zmax: zmax,
        hovertemplate:
          "<b style='color: #1f2937'>Strike:</b> <span style='color: #1f2937'>%{x}</span><br>" +
          "<b style='color: #1f2937'>Expiry:</b> <span style='color: #1f2937'>%{y}</span><br>" +
          "<b style='color: #1f2937'>Value:</b> <span style='color: #1f2937'>%{z:,.0f}</span><br>" +
          "<b style='color: #1f2937'>Call OI:</b> <span style='color: #1f2937'>%{customdata[0]:,}</span><br>" +
          "<b style='color: #1f2937'>Put OI:</b> <span style='color: #1f2937'>%{customdata[1]:,}</span><br>" +
          "<b style='color: #1f2937'>C/P Ratio:</b> <span style='color: #1f2937'>%{customdata[2]:.2f}</span><br>" +
          "<b style='color: #1f2937'>Pin Prob:</b> <span style='color: #1f2937'>%{customdata[3]:.0f}%</span><br>" +
          "<b style='color: #1f2937'>Distance:</b> <span style='color: #1f2937'>%{customdata[4]}%</span><br>" +
          "<extra></extra>",
        customdata: data.expiryLabels.map((_, expiryIndex) =>
          data.strikes.map((_, strikeIndex) => [
            data.callOI[expiryIndex][strikeIndex],
            data.putOI[expiryIndex][strikeIndex],
            data.callPutRatio[expiryIndex][strikeIndex],
            data.pinProbability[expiryIndex][strikeIndex],
            data.distanceFromSpotFlat[expiryIndex * data.strikes.length + strikeIndex],
          ]),
        ),
        showscale: true,
        colorbar: {
          title: {
            text: colorbarTitle,
            font: { size: 12, color: "#e5e7eb" },
          },
          tickformat: viewMode === "ratio" ? ".2f" : ",",
          len: 0.8,
          tickfont: { color: "#e5e7eb" },
          outlinecolor: "#e5e7eb",
          outlinewidth: 1,
        },
      }

      // Create annotations for high pin probability areas
      const annotations = []

      // Spot price line annotation
      annotations.push({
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
      })

      // Max OI annotation
      annotations.push({
        x: data.maxOIStrike,
        y: data.expiryLabels.indexOf(data.maxOIExpiry),
        text: `Max OI<br>${data.maxOIValue.toLocaleString()}`,
        showarrow: true,
        arrowhead: 2,
        arrowsize: 1,
        arrowwidth: 2,
        arrowcolor: "rgba(255, 255, 255, 0.9)",
        font: { color: "#000000", size: 10, family: "Inter, sans-serif" },
        bgcolor: "rgba(255, 255, 255, 0.95)",
        bordercolor: "rgba(255, 255, 255, 0.9)",
        borderwidth: 2,
      })

      // Add OI wall annotations if showing pin levels
      if (showPinLevels) {
        data.oiWalls.slice(0, 3).forEach((wall, index) => {
          annotations.push({
            x: wall.strike,
            y: data.expiryLabels.indexOf(wall.expiry),
            text: `OI Wall<br>${wall.oi.toLocaleString()}`,
            showarrow: true,
            arrowhead: 2,
            arrowsize: 0.8,
            arrowwidth: 1,
            arrowcolor: "rgba(255, 193, 7, 0.8)",
            font: { color: "#000000", size: 9, family: "Inter, sans-serif" },
            bgcolor: "rgba(255, 255, 255, 0.9)",
            bordercolor: "rgba(255, 193, 7, 0.8)",
            borderwidth: 1,
          })
        })
      }

      const layout = {
        title: {
          text: title,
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
        margin: { l: 80, r: 120, t: 60, b: 60 },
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
              color: "rgba(255, 255, 255, 0.9)",
              width: 4,
              dash: "dash",
            },
          },
        ],
        annotations: annotations,
      }

      const config = {
        responsive: true,
        displayModeBar: true,
        modeBarButtonsToRemove: ["pan2d", "lasso2d", "select2d", "autoScale2d"],
        displaylogo: false,
        toImageButtonOptions: {
          format: "png",
          filename: `oi_heatmap_${viewMode}`,
          height: isFullscreen ? 800 : 600,
          width: isFullscreen ? 1200 : 1000,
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
  }, [viewMode, showPinLevels, isFullscreen, selectedTickers, selectedExpiry, contractType])

  return (
    <Card className={isFullscreen ? "fixed inset-0 z-50 m-4" : ""}>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <span>Open Interest Distribution Heatmap</span>
          <div className="flex items-center space-x-2">
            {/* View Mode Selector */}
            <div className="flex items-center space-x-1">
              <Button
                variant={viewMode === "total" ? "default" : "outline"}
                size="sm"
                onClick={() => setViewMode("total")}
                className="text-xs"
              >
                Total
              </Button>
              <Button
                variant={viewMode === "calls" ? "default" : "outline"}
                size="sm"
                onClick={() => setViewMode("calls")}
                className="text-xs"
              >
                Calls
              </Button>
              <Button
                variant={viewMode === "puts" ? "default" : "outline"}
                size="sm"
                onClick={() => setViewMode("puts")}
                className="text-xs"
              >
                Puts
              </Button>
              <Button
                variant={viewMode === "ratio" ? "default" : "outline"}
                size="sm"
                onClick={() => setViewMode("ratio")}
                className="text-xs"
              >
                C/P Ratio
              </Button>
              <Button
                variant={viewMode === "gamma" ? "default" : "outline"}
                size="sm"
                onClick={() => setViewMode("gamma")}
                className="text-xs"
              >
                Gamma
              </Button>
            </div>

            {/* Controls */}
            <Button
              variant={showPinLevels ? "default" : "outline"}
              size="sm"
              onClick={() => setShowPinLevels(!showPinLevels)}
              className="text-xs"
            >
              <Target className="h-3 w-3 mr-1" />
              Pin Levels
            </Button>

            <Button variant="outline" size="sm" onClick={() => setIsFullscreen(!isFullscreen)} className="text-xs">
              <Maximize2 className="h-3 w-3" />
            </Button>

            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                // Trigger download
                if (chartRef.current && (window as any).Plotly) {
                  ;(window as any).Plotly.downloadImage(chartRef.current, {
                    format: "png",
                    filename: `oi_heatmap_${viewMode}`,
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
          </div>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {/* Current Filter Display */}
          <div className="text-sm text-muted-foreground">
            Showing: {selectedTickers.join(", ")} • {selectedExpiry === "all" ? "All Expiries" : selectedExpiry} •{" "}
            {contractType} • View: {viewMode.charAt(0).toUpperCase() + viewMode.slice(1)}
          </div>

          {/* Key Metrics Dashboard */}
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4 p-4 bg-muted/30 rounded-lg">
            <div className="text-center">
              <div className="text-xl font-bold text-white">{data.spotPrice.toFixed(2)}</div>
              <div className="text-xs text-gray-300">Current Spot</div>
            </div>
            <div className="text-center">
              <div className="text-xl font-bold text-purple-600">{data.maxOIStrike}</div>
              <div className="text-xs text-gray-300">Max OI Strike</div>
              <div className="text-xs text-gray-400">{data.maxOIExpiry}</div>
            </div>
            <div className="text-center">
              <div className="text-xl font-bold text-blue-600">{data.maxOIValue.toLocaleString()}</div>
              <div className="text-xs text-gray-300">Peak OI</div>
              <div className="text-xs text-gray-400">contracts</div>
            </div>
            <div className="text-center">
              <div className="text-xl font-bold text-green-600">{data.avgCallPutRatio.toFixed(2)}</div>
              <div className="text-xs text-gray-300">Avg C/P Ratio</div>
              <div className="text-xs text-gray-400">
                {data.avgCallPutRatio > 1.2 ? "Bullish" : data.avgCallPutRatio < 0.8 ? "Bearish" : "Neutral"}
              </div>
            </div>
            <div className="text-center">
              <div className="text-xl font-bold text-yellow-600">{data.oiWalls.length}</div>
              <div className="text-xs text-gray-300">OI Walls</div>
              <div className="text-xs text-gray-400">identified</div>
            </div>
          </div>

          {/* Chart */}
          <div ref={chartRef} style={{ width: "100%", height: isFullscreen ? "calc(100vh - 200px)" : "600px" }} />

          {/* OI Walls Analysis */}
          {data.oiWalls.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center">
                  <Zap className="h-4 w-4 mr-2 text-yellow-400" />
                  Identified OI Walls
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {data.oiWalls.map((wall, index) => (
                    <div key={index} className="p-3 bg-muted/20 rounded-lg border border-yellow-400/20">
                      <div className="flex items-center justify-between mb-2">
                        <Badge variant="outline" className="text-yellow-400 border-yellow-400">
                          #{index + 1} Wall
                        </Badge>
                        <div className="text-right">
                          <div className="text-sm font-medium text-white">{wall.strike}</div>
                          <div className="text-xs text-gray-300">{wall.expiry}</div>
                        </div>
                      </div>
                      <div className="space-y-1 text-xs">
                        <div className="flex justify-between">
                          <span className="text-gray-300">Total OI:</span>
                          <span className="font-medium text-white">{wall.oi.toLocaleString()}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-300">Pin Probability:</span>
                          <span
                            className={`font-medium ${
                              wall.pinProb > 70
                                ? "text-red-400"
                                : wall.pinProb > 50
                                  ? "text-yellow-400"
                                  : "text-green-400"
                            }`}
                          >
                            {wall.pinProb.toFixed(0)}%
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-300">Distance:</span>
                          <span className="font-medium text-white">
                            {(((wall.strike - data.spotPrice) / data.spotPrice) * 100).toFixed(2)}%
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-300">Direction:</span>
                          <div className="flex items-center">
                            {wall.strike > data.spotPrice ? (
                              <TrendingUp className="h-3 w-3 text-green-400 mr-1" />
                            ) : (
                              <TrendingDown className="h-3 w-3 text-red-400 mr-1" />
                            )}
                            <span className={wall.strike > data.spotPrice ? "text-green-400" : "text-red-400"}>
                              {wall.strike > data.spotPrice ? "Above" : "Below"}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Summary Statistics */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">OI Distribution Summary</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex justify-between">
                    <span className="text-gray-300">Total Call OI:</span>
                    <span className="font-medium text-green-400">{data.totalCallOI.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-300">Total Put OI:</span>
                    <span className="font-medium text-red-400">{data.totalPutOI.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between border-t pt-2">
                    <span className="text-gray-300">Total OI:</span>
                    <span className="font-medium text-white">
                      {(data.totalCallOI + data.totalPutOI).toLocaleString()}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-300">Call Percentage:</span>
                    <span className="font-medium text-green-400">
                      {((data.totalCallOI / (data.totalCallOI + data.totalPutOI)) * 100).toFixed(1)}%
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-300">Put Percentage:</span>
                    <span className="font-medium text-red-400">
                      {((data.totalPutOI / (data.totalCallOI + data.totalPutOI)) * 100).toFixed(1)}%
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-300">Total Dollar OI:</span>
                    <span className="font-medium text-blue-400">${data.totalDollarOI.toFixed(1)}B</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">Market Intelligence</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex justify-between">
                    <span className="text-gray-300">Market Sentiment:</span>
                    <span
                      className={`font-medium ${
                        data.avgCallPutRatio > 1.2
                          ? "text-green-400"
                          : data.avgCallPutRatio < 0.8
                            ? "text-red-400"
                            : "text-white"
                      }`}
                    >
                      {data.avgCallPutRatio > 1.2 ? "Bullish" : data.avgCallPutRatio < 0.8 ? "Bearish" : "Neutral"}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-300">OI Concentration:</span>
                    <span className="font-medium text-white">
                      {((data.maxOIValue / (data.totalCallOI + data.totalPutOI)) * 100).toFixed(1)}%
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-300">Max Gamma Exp:</span>
                    <span className="font-medium text-purple-400">${data.maxGammaExp.toFixed(1)}M</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-300">Pin Risk Level:</span>
                    <span
                      className={`font-medium ${
                        data.oiWalls.length > 3
                          ? "text-red-400"
                          : data.oiWalls.length > 1
                            ? "text-yellow-400"
                            : "text-green-400"
                      }`}
                    >
                      {data.oiWalls.length > 3 ? "High" : data.oiWalls.length > 1 ? "Medium" : "Low"}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-300">Nearest Wall:</span>
                    <span className="font-medium text-yellow-400">
                      {data.oiWalls.length > 0
                        ? `${data.oiWalls[0].strike} (${(((data.oiWalls[0].strike - data.spotPrice) / data.spotPrice) * 100).toFixed(1)}%)`
                        : "None"}
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Chart Description */}
          <div className="text-sm text-gray-300 space-y-2">
            <p>
              <strong>Open Interest Distribution Heatmap:</strong> This advanced 2D visualization shows OI concentration
              patterns across strikes and expiration dates. Bright areas indicate high OI concentration and potential
              support/resistance levels.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <strong>View Modes:</strong>
                <ul className="list-disc list-inside mt-1 space-y-1">
                  <li>
                    <span className="text-blue-400">Total:</span> Combined call and put OI
                  </li>
                  <li>
                    <span className="text-green-400">Calls:</span> Call open interest only
                  </li>
                  <li>
                    <span className="text-red-400">Puts:</span> Put open interest only
                  </li>
                  <li>
                    <span className="text-purple-400">C/P Ratio:</span> Call-to-put ratio distribution
                  </li>
                  <li>
                    <span className="text-purple-400">Gamma:</span> Gamma exposure concentration
                  </li>
                </ul>
              </div>
              <div>
                <strong>Key Features:</strong>
                <ul className="list-disc list-inside mt-1 space-y-1">
                  <li>
                    <span className="text-white">White dashed line:</span> Current spot price
                  </li>
                  <li>
                    <span className="text-yellow-400">Yellow markers:</span> OI walls (high concentration)
                  </li>
                  <li>
                    <span className="text-white">White markers:</span> Maximum OI location
                  </li>
                  <li>Interactive hover for detailed strike/expiry data</li>
                  <li>Fullscreen mode for detailed analysis</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
