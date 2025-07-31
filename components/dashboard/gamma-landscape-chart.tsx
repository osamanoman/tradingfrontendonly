"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useEffect, useRef, useState } from "react"
import { Filter, ChevronDown, BarChart3, TrendingUp } from "lucide-react"
import { cn } from "@/lib/utils"

// Available ticker options
const tickers = [
  { value: "SPX", label: "SPX" },
  { value: "NDX", label: "NDX" },
  { value: "RUT", label: "RUT" },
  { value: "SPY", label: "SPY" },
  { value: "QQQ", label: "QQQ" },
  { value: "IWM", label: "IWM" },
  { value: "AAPL", label: "AAPL" },
  { value: "MSFT", label: "MSFT" },
  { value: "AMZN", label: "AMZN" },
  { value: "GOOGL", label: "GOOGL" },
  { value: "TSLA", label: "TSLA" },
  { value: "NVDA", label: "NVDA" },
  { value: "META", label: "META" },
]

// Available expiry options
const expiryDates = [
  { value: "0dte", label: "0 DTE" },
  { value: "1dte", label: "1 DTE" },
  { value: "weekly", label: "Weekly" },
  { value: "monthly", label: "Monthly" },
  { value: "all", label: "All Expiries" },
]

// Mock data representing realistic gamma exposure calculations
const generateGammaLandscapeData = (spotPrice = 4967.23, ticker = "SPX", expiry = "0dte", contractType = "both") => {
  const strikes = []
  const callGamma = []
  const putGamma = []
  const totalGamma = []
  const callOI = []
  const putOI = []
  const distanceFromSpot = []

  // Adjust spot price based on ticker
  const tickerSpotPrices: { [key: string]: number } = {
    SPX: 4967.23,
    NDX: 16234.45,
    RUT: 2089.12,
    SPY: 496.78,
    QQQ: 412.34,
    IWM: 208.91,
    AAPL: 189.45,
    MSFT: 378.23,
    AMZN: 145.67,
    GOOGL: 134.89,
    TSLA: 234.56,
    NVDA: 456.78,
    META: 298.34,
  }

  const currentSpot = tickerSpotPrices[ticker] || spotPrice

  // Adjust strike intervals based on ticker
  const strikeInterval = ticker.includes("X") ? 25 : ticker === "SPY" ? 5 : 2.5

  // Generate strikes around spot price (±10%)
  const minStrike = Math.floor((currentSpot * 0.9) / strikeInterval) * strikeInterval
  const maxStrike = Math.ceil((currentSpot * 1.1) / strikeInterval) * strikeInterval

  // Adjust gamma intensity based on expiry
  const expiryMultiplier = expiry === "0dte" ? 1.5 : expiry === "1dte" ? 1.2 : expiry === "weekly" ? 1.0 : 0.8

  for (let strike = minStrike; strike <= maxStrike; strike += strikeInterval) {
    const distanceToSpot = (strike - currentSpot) / currentSpot
    const moneyness = Math.abs(distanceToSpot)

    // Realistic OI distribution (higher near ATM)
    const callOpenInterest = Math.max(
      100,
      Math.floor(15000 * Math.exp(-moneyness * 8) * (1 + Math.random() * 0.5) * expiryMultiplier),
    )
    const putOpenInterest = Math.max(
      100,
      Math.floor(12000 * Math.exp(-moneyness * 6) * (1 + Math.random() * 0.5) * expiryMultiplier),
    )

    // Realistic gamma values (higher near ATM, calls vs puts)
    const callGammaValue =
      strike > currentSpot
        ? 0.008 * Math.exp(-moneyness * 12) * (1 + Math.random() * 0.3) * expiryMultiplier
        : 0.012 * Math.exp(-moneyness * 8) * (1 + Math.random() * 0.3) * expiryMultiplier

    const putGammaValue =
      strike < currentSpot
        ? 0.008 * Math.exp(-moneyness * 12) * (1 + Math.random() * 0.3) * expiryMultiplier
        : 0.012 * Math.exp(-moneyness * 8) * (1 + Math.random() * 0.3) * expiryMultiplier

    // Calculate gamma exposure: gamma × OI × spot²
    const callGEX = (callGammaValue * callOpenInterest * Math.pow(currentSpot, 2)) / 1000000 // Convert to millions
    const putGEX = (putGammaValue * putOpenInterest * Math.pow(currentSpot, 2)) / 1000000
    const totalGEX = callGEX + putGEX

    strikes.push(strike)

    // Apply contract type filter
    if (contractType === "calls" || contractType === "both") {
      callGamma.push(callGEX)
    } else {
      callGamma.push(0)
    }

    if (contractType === "puts" || contractType === "both") {
      putGamma.push(putGEX)
    } else {
      putGamma.push(0)
    }

    totalGamma.push(contractType === "calls" ? callGEX : contractType === "puts" ? putGEX : totalGEX)
    callOI.push(callOpenInterest)
    putOI.push(putOpenInterest)
    distanceFromSpot.push((((strike - currentSpot) / currentSpot) * 100).toFixed(2))
  }

  // Calculate cumulative net gamma for line profile
  const netGamma = callGamma.map((call, i) => call - putGamma[i])
  const cumulativeNetGamma = []
  let runningSum = 0

  for (let i = 0; i < netGamma.length; i++) {
    runningSum += netGamma[i]
    cumulativeNetGamma.push(runningSum)
  }

  return {
    strikes,
    callGamma,
    putGamma,
    totalGamma,
    netGamma,
    cumulativeNetGamma,
    callOI,
    putOI,
    distanceFromSpot,
    spotPrice: currentSpot,
    ticker,
    expiry,
    contractType,
  }
}

export function GammaLandscapeChart() {
  const barChartRef = useRef<HTMLDivElement>(null)
  const lineChartRef = useRef<HTMLDivElement>(null)

  // Local filter state
  const [selectedTicker, setSelectedTicker] = useState("SPX")
  const [selectedExpiry, setSelectedExpiry] = useState("0dte")
  const [contractType, setContractType] = useState("both")
  const [isLiveData, setIsLiveData] = useState(true)
  const [activeTab, setActiveTab] = useState("bars")

  // UI state
  const [tickerDropdownOpen, setTickerDropdownOpen] = useState(false)
  const [expiryDropdownOpen, setExpiryDropdownOpen] = useState(false)

  const data = generateGammaLandscapeData(4967.23, selectedTicker, selectedExpiry, contractType)

  const getExpiryLabel = () => {
    return expiryDates.find((exp) => exp.value === selectedExpiry)?.label || "Select Expiry"
  }

  const hasData = data.totalGamma.some((val) => val > 0)

  // Render Bar Chart
  useEffect(() => {
    if (!barChartRef.current || activeTab !== "bars") return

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

    const renderBarChart = async () => {
      await loadPlotly()

      if (!(window as any).Plotly || !barChartRef.current) return

      const Plotly = (window as any).Plotly

      if (!hasData) {
        barChartRef.current.innerHTML = `
          <div class="flex flex-col items-center justify-center h-[450px] text-center">
            <div class="text-white/70 text-lg mb-4">No gamma data for this selection</div>
            <button class="px-4 py-2 bg-[#2EF4A6] text-[#0E0E12] rounded-md font-medium hover:bg-[#2EF4A6]/90 transition-colors" onclick="this.closest('.space-y-4').querySelector('[data-expiry-reset]').click()">
              Switch to 0 DTE
            </button>
          </div>
        `
        return
      }

      const traces = []

      // Add call gamma trace if showing calls
      if (contractType === "calls" || contractType === "both") {
        traces.push({
          x: data.strikes,
          y: data.callGamma,
          type: "bar" as const,
          name: "Call Gamma Exposure",
          marker: {
            color: "rgba(46, 244, 166, 0.8)", // #2EF4A6
            line: {
              color: "rgba(46, 244, 166, 1)",
              width: 1,
            },
          },
          hovertemplate:
            "<b style='color: #1f2937'>Strike:</b> <span style='color: #1f2937'>%{x}</span><br>" +
            "<b style='color: #1f2937'>Call GEX:</b> <span style='color: #1f2937'>$%{y:.1f}M</span><br>" +
            "<b style='color: #1f2937'>Call OI:</b> <span style='color: #1f2937'>%{customdata[0]:,}</span><br>" +
            "<b style='color: #1f2937'>Distance from Spot:</b> <span style='color: #1f2937'>%{customdata[1]}%</span><br>" +
            "<extra></extra>",
          customdata: data.strikes.map((_, i) => [data.callOI[i], data.distanceFromSpot[i]]),
        })
      }

      // Add put gamma trace if showing puts
      if (contractType === "puts" || contractType === "both") {
        traces.push({
          x: data.strikes,
          y: data.putGamma,
          type: "bar" as const,
          name: "Put Gamma Exposure",
          marker: {
            color: "rgba(255, 92, 92, 0.8)", // #FF5C5C
            line: {
              color: "rgba(255, 92, 92, 1)",
              width: 1,
            },
          },
          hovertemplate:
            "<b style='color: #1f2937'>Strike:</b> <span style='color: #1f2937'>%{x}</span><br>" +
            "<b style='color: #1f2937'>Put GEX:</b> <span style='color: #1f2937'>$%{y:.1f}M</span><br>" +
            "<b style='color: #1f2937'>Put OI:</b> <span style='color: #1f2937'>%{customdata[0]:,}</span><br>" +
            "<b style='color: #1f2937'>Distance from Spot:</b> <span style='color: #1f2937'>%{customdata[1]}%</span><br>" +
            "<extra></extra>",
          customdata: data.strikes.map((_, i) => [data.putOI[i], data.distanceFromSpot[i]]),
        })
      }

      // Find peak gamma for highlighting
      const maxGammaIndex = data.totalGamma.indexOf(Math.max(...data.totalGamma))
      const maxGammaStrike = data.strikes[maxGammaIndex]

      const layout = {
        title: {
          text: `${selectedTicker} Gamma Exposure by Strike Price (${getExpiryLabel()})`,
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
          title: "Gamma Exposure ($M)",
          gridcolor: "rgba(156, 163, 175, 0.3)",
          showgrid: true,
          titlefont: { color: "#e5e7eb" },
          tickfont: { color: "#e5e7eb" },
        },
        barmode: contractType === "both" ? "stack" : "group",
        hovermode: "x unified",
        plot_bgcolor: "rgba(0,0,0,0)",
        paper_bgcolor: "rgba(0,0,0,0)",
        font: { family: "Inter, sans-serif", size: 12, color: "#e5e7eb" },
        margin: { l: 60, r: 40, t: 60, b: 60 },
        showlegend: contractType === "both",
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
            y1: Math.max(...data.totalGamma) * 1.1,
            line: {
              color: "rgba(59, 130, 246, 0.8)",
              width: 3,
              dash: "dash",
            },
          },
        ],
        annotations: [
          // Spot price annotation
          {
            x: data.spotPrice,
            y: Math.max(...data.totalGamma) * 1.05,
            text: `Spot: ${data.spotPrice.toFixed(2)}`,
            showarrow: true,
            arrowhead: 2,
            arrowsize: 1,
            arrowwidth: 2,
            arrowcolor: "rgba(59, 130, 246, 0.8)",
            font: { color: "#000000", size: 12 },
            bgcolor: "rgba(255, 255, 255, 0.95)",
            bordercolor: "rgba(59, 130, 246, 0.8)",
            borderwidth: 1,
          },
          // Max gamma annotation
          {
            x: maxGammaStrike,
            y: data.totalGamma[maxGammaIndex] * 1.1,
            text: `Gamma Wall<br>${maxGammaStrike}`,
            showarrow: true,
            arrowhead: 2,
            arrowsize: 1,
            arrowwidth: 2,
            arrowcolor: "rgba(168, 85, 247, 0.8)",
            font: { color: "#000000", size: 11 },
            bgcolor: "rgba(255, 255, 255, 0.95)",
            bordercolor: "rgba(168, 85, 247, 0.8)",
            borderwidth: 1,
          },
        ],
        transitions: [
          {
            duration: 150,
            easing: "ease-out",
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
          filename: `gamma_landscape_${selectedTicker}_${selectedExpiry}`,
          height: 500,
          width: 800,
          scale: 1,
        },
      }

      Plotly.newPlot(barChartRef.current, traces, layout, config)
    }

    renderBarChart()

    return () => {
      if (barChartRef.current && (window as any).Plotly) {
        ;(window as any).Plotly.purge(barChartRef.current)
      }
    }
  }, [selectedTicker, selectedExpiry, contractType, hasData, activeTab])

  // Render Line Chart
  useEffect(() => {
    if (!lineChartRef.current || activeTab !== "line") return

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

    const renderLineChart = async () => {
      await loadPlotly()

      if (!(window as any).Plotly || !lineChartRef.current) return

      const Plotly = (window as any).Plotly

      if (!hasData) {
        lineChartRef.current.innerHTML = `
          <div class="flex flex-col items-center justify-center h-[450px] text-center">
            <div class="text-white/70 text-lg mb-4">No gamma data for this selection</div>
            <button class="px-4 py-2 bg-[#2EF4A6] text-[#0E0E12] rounded-md font-medium hover:bg-[#2EF4A6]/90 transition-colors" onclick="this.closest('.space-y-4').querySelector('[data-expiry-reset]').click()">
              Switch to 0 DTE
            </button>
          </div>
        `
        return
      }

      // Create line segments with different colors based on positive/negative values
      // const positivePoints = []
      // const negativePoints = []
      // const zeroCrossings = []

      // for (let i = 0; i < data.strikes.length; i++) {
      //   const point = {
      //     x: data.strikes[i],
      //     y: data.cumulativeNetGamma[i],
      //     customdata: [data.distanceFromSpot[i]],
      //   }

      //   if (data.cumulativeNetGamma[i] >= 0) {
      //     positivePoints.push(point)
      //   } else {
      //     negativePoints.push(point)
      //   }

      //   // Find zero crossings
      //   if (i > 0) {
      //     const prev = data.cumulativeNetGamma[i - 1]
      //     const curr = data.cumulativeNetGamma[i]
      //     if ((prev >= 0 && curr < 0) || (prev < 0 && curr >= 0)) {
      //       // Linear interpolation to find exact crossing point
      //       const ratio = Math.abs(prev) / (Math.abs(prev) + Math.abs(curr))
      //       const crossingStrike = data.strikes[i - 1] + ratio * (data.strikes[i] - data.strikes[i - 1])
      //       zeroCrossings.push({ x: crossingStrike, y: 0 })
      //     }
      //   }
      // }

      // const traces = [
      //   // Positive cumulative gamma (purple)
      //   {
      //     x: data.strikes,
      //     y: data.cumulativeNetGamma,
      //     type: "scatter" as const,
      //     mode: "lines+markers" as const,
      //     name: "Cumulative Net Gamma",
      //     line: {
      //       color: data.cumulativeNetGamma.map((val) =>
      //         val >= 0 ? "rgba(168, 85, 247, 0.9)" : "rgba(251, 146, 60, 0.9)",
      //       ),
      //       width: 3,
      //     },
      //     marker: {
      //       color: data.cumulativeNetGamma.map((val) => (val >= 0 ? "rgba(168, 85, 247, 1)" : "rgba(251, 146, 60, 1)")),
      //       size: 6,
      //       line: {
      //         color: "rgba(255, 255, 255, 0.8)",
      //         width: 1,
      //       },
      //     },
      //     hovertemplate:
      //       "<b style='color: #1f2937'>Strike:</b> <span style='color: #1f2937'>%{x}</span><br>" +
      //       "<b style='color: #1f2937'>Cumulative Net γ:</b> <span style='color: %{y:.1f >= 0 ? '#10b981' : '#ef4444'}'>$%{y:.1f}M</span><br>" +
      //       "<b style='color: #1f2937'>Distance from Spot:</b> <span style='color: #1f2937'>%{customdata[0]}%</span><br>" +
      //       "<extra></extra>",
      //     customdata: data.strikes.map((_, i) => [data.distanceFromSpot[i]]),
      //   },
      // ]

      // Create separate traces for positive and negative segments
      const traces = []

      // Split data into positive and negative segments
      const positiveSegments = []
      const negativeSegments = []
      let currentSegment = null
      let currentType = null

      for (let i = 0; i < data.strikes.length; i++) {
        const value = data.cumulativeNetGamma[i]
        const isPositive = value >= 0

        if (currentType !== isPositive) {
          // Starting a new segment
          if (currentSegment && currentSegment.length > 0) {
            if (currentType) {
              positiveSegments.push([...currentSegment])
            } else {
              negativeSegments.push([...currentSegment])
            }
          }
          currentSegment = []
          currentType = isPositive
        }

        currentSegment.push({
          x: data.strikes[i],
          y: value,
          customdata: [data.distanceFromSpot[i]],
        })
      }

      // Add the last segment
      if (currentSegment && currentSegment.length > 0) {
        if (currentType) {
          positiveSegments.push(currentSegment)
        } else {
          negativeSegments.push(currentSegment)
        }
      }

      // Create traces for positive segments
      positiveSegments.forEach((segment, index) => {
        traces.push({
          x: segment.map((p) => p.x),
          y: segment.map((p) => p.y),
          type: "scatter",
          mode: "lines+markers",
          name: index === 0 ? "Positive Net Gamma" : "",
          showlegend: index === 0,
          line: {
            color: "rgba(168, 85, 247, 0.9)", // Purple
            width: 3,
          },
          marker: {
            color: "rgba(168, 85, 247, 1)",
            size: 6,
            line: {
              color: "rgba(255, 255, 255, 0.8)",
              width: 1,
            },
          },
          hovertemplate:
            "<b style='color: #1f2937'>Strike:</b> <span style='color: #1f2937'>%{x}</span><br>" +
            "<b style='color: #1f2937'>Cumulative Net γ:</b> <span style='color: #10b981'>$%{y:.1f}M</span><br>" +
            "<b style='color: #1f2937'>Distance from Spot:</b> <span style='color: #1f2937'>%{customdata[0]}%</span><br>" +
            "<extra></extra>",
          customdata: segment.map((p) => [p.customdata[0]]),
        })
      })

      // Create traces for negative segments
      negativeSegments.forEach((segment, index) => {
        traces.push({
          x: segment.map((p) => p.x),
          y: segment.map((p) => p.y),
          type: "scatter",
          mode: "lines+markers",
          name: index === 0 ? "Negative Net Gamma" : "",
          showlegend: index === 0,
          line: {
            color: "rgba(251, 146, 60, 0.9)", // Orange
            width: 3,
          },
          marker: {
            color: "rgba(251, 146, 60, 1)",
            size: 6,
            line: {
              color: "rgba(255, 255, 255, 0.8)",
              width: 1,
            },
          },
          hovertemplate:
            "<b style='color: #1f2937'>Strike:</b> <span style='color: #1f2937'>%{x}</span><br>" +
            "<b style='color: #1f2937'>Cumulative Net γ:</b> <span style='color: #ef4444'>$%{y:.1f}M</span><br>" +
            "<b style='color: #1f2937'>Distance from Spot:</b> <span style='color: #1f2937'>%{customdata[0]}%</span><br>" +
            "<extra></extra>",
          customdata: segment.map((p) => [p.customdata[0]]),
        })
      })

      // If no segments were created, create a single trace with all data
      if (traces.length === 0) {
        traces.push({
          x: data.strikes,
          y: data.cumulativeNetGamma,
          type: "scatter",
          mode: "lines+markers",
          name: "Cumulative Net Gamma",
          line: {
            color: "rgba(168, 85, 247, 0.9)",
            width: 3,
          },
          marker: {
            color: "rgba(168, 85, 247, 1)",
            size: 6,
            line: {
              color: "rgba(255, 255, 255, 0.8)",
              width: 1,
            },
          },
          hovertemplate:
            "<b style='color: #1f2937'>Strike:</b> <span style='color: #1f2937'>%{x}</span><br>" +
            "<b style='color: #1f2937'>Cumulative Net γ:</b> <span style='color: #1f2937'>$%{y:.1f}M</span><br>" +
            "<b style='color: #1f2937'>Distance from Spot:</b> <span style='color: #1f2937'>%{customdata[0]}%</span><br>" +
            "<extra></extra>",
          customdata: data.strikes.map((_, i) => [data.distanceFromSpot[i]]),
        })
      }

      const maxAbsGamma = Math.max(...data.cumulativeNetGamma.map(Math.abs))

      const layout = {
        title: {
          text: `${selectedTicker} Cumulative Net Gamma Profile (${getExpiryLabel()})`,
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
          title: "Cumulative Net Gamma ($M)",
          gridcolor: "rgba(156, 163, 175, 0.3)",
          showgrid: true,
          titlefont: { color: "#e5e7eb" },
          tickfont: { color: "#e5e7eb" },
          zeroline: true,
          zerolinecolor: "rgba(156, 163, 175, 0.6)",
          zerolinewidth: 2,
        },
        hovermode: "x unified",
        plot_bgcolor: "rgba(0,0,0,0)",
        paper_bgcolor: "rgba(0,0,0,0)",
        font: { family: "Inter, sans-serif", size: 12, color: "#e5e7eb" },
        margin: { l: 60, r: 40, t: 60, b: 60 },
        showlegend: traces.length > 1,
        hoverlabel: {
          bgcolor: "rgba(255, 255, 255, 0.95)",
          bordercolor: "rgba(156, 163, 175, 0.5)",
          font: { color: "#1f2937", family: "Inter, sans-serif", size: 12 },
        },
        shapes: [
          // Zero line (dashed grey)
          {
            type: "line",
            x0: Math.min(...data.strikes),
            y0: 0,
            x1: Math.max(...data.strikes),
            y1: 0,
            line: {
              color: "rgba(156, 163, 175, 0.6)",
              width: 2,
              dash: "dash",
            },
          },
          // Spot price line (blue dotted)
          {
            type: "line",
            x0: data.spotPrice,
            y0: -maxAbsGamma * 1.1,
            x1: data.spotPrice,
            y1: maxAbsGamma * 1.1,
            line: {
              color: "rgba(59, 130, 246, 0.8)",
              width: 3,
              dash: "dot",
            },
          },
        ],
        annotations: [
          // Spot price annotation
          {
            x: data.spotPrice,
            y: maxAbsGamma * 1.05,
            text: `Spot: ${data.spotPrice.toFixed(2)}`,
            showarrow: true,
            arrowhead: 2,
            arrowsize: 1,
            arrowwidth: 2,
            arrowcolor: "rgba(59, 130, 246, 0.8)",
            font: { color: "#000000", size: 12 },
            bgcolor: "rgba(255, 255, 255, 0.95)",
            bordercolor: "rgba(59, 130, 246, 0.8)",
            borderwidth: 1,
          },
          // Zero crossing annotations
          // ...zeroCrossings.map((crossing, index) => ({
          //   x: crossing.x,
          //   y: 0,
          //   text: `γ Flip<br>${crossing.x.toFixed(0)}`,
          //   showarrow: true,
          //   arrowhead: 2,
          //   arrowsize: 1,
          //   arrowwidth: 2,
          //   arrowcolor: "rgba(156, 163, 175, 0.8)",
          //   font: { color: "#000000", size: 10 },
          //   bgcolor: "rgba(255, 255, 255, 0.95)",
          //   bordercolor: "rgba(156, 163, 175, 0.8)",
          //   borderwidth: 1,
          //   ay: index % 2 === 0 ? -30 : 30, // Alternate annotation positions
          // })),
        ],
        transitions: [
          {
            duration: 150,
            easing: "ease-out",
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
          filename: `gamma_profile_${selectedTicker}_${selectedExpiry}`,
          height: 500,
          width: 800,
          scale: 1,
        },
      }

      Plotly.newPlot(lineChartRef.current, traces, layout, config)
    }

    renderLineChart()

    return () => {
      if (lineChartRef.current && (window as any).Plotly) {
        ;(window as any).Plotly.purge(lineChartRef.current)
      }
    }
  }, [selectedTicker, selectedExpiry, contractType, hasData, activeTab])

  // Mobile Filter Content
  const FilterContent = () => (
    <div className="space-y-6">
      {/* Mobile Ticker Filter */}
      <div className="space-y-3">
        <label className="text-sm font-semibold text-white">Ticker</label>
        <div className="grid grid-cols-3 gap-2">
          {tickers.map((ticker) => (
            <Button
              key={ticker.value}
              variant={selectedTicker === ticker.value ? "default" : "outline"}
              size="sm"
              onClick={() => setSelectedTicker(ticker.value)}
              className={cn(
                "h-9 text-sm font-medium transition-all duration-150",
                selectedTicker === ticker.value
                  ? "bg-[#2EF4A6] text-[#0E0E12] hover:bg-[#2EF4A6]/90"
                  : "border-[#2B2B37] text-white hover:bg-[#16161D]",
              )}
            >
              {ticker.label}
            </Button>
          ))}
        </div>
      </div>

      {/* Mobile Expiry Filter */}
      <div className="space-y-3">
        <label className="text-sm font-semibold text-white">Expiry</label>
        <div className="grid grid-cols-2 gap-2">
          {expiryDates.map((expiry) => (
            <Button
              key={expiry.value}
              variant={selectedExpiry === expiry.value ? "default" : "outline"}
              size="sm"
              onClick={() => setSelectedExpiry(expiry.value)}
              className={cn(
                "h-9 text-sm font-medium transition-all duration-150",
                selectedExpiry === expiry.value
                  ? "bg-[#2EF4A6] text-[#0E0E12] hover:bg-[#2EF4A6]/90"
                  : "border-[#2B2B37] text-white hover:bg-[#16161D]",
              )}
            >
              {expiry.label}
            </Button>
          ))}
        </div>
      </div>

      {/* Mobile Contract Type Filter */}
      <div className="space-y-3">
        <label className="text-sm font-semibold text-white">Contract Type</label>
        <div className="grid grid-cols-3 gap-2">
          {["calls", "both", "puts"].map((type) => (
            <Button
              key={type}
              variant={contractType === type ? "default" : "outline"}
              size="sm"
              onClick={() => setContractType(type)}
              className={cn(
                "h-9 text-sm font-medium transition-all duration-150 capitalize",
                contractType === type
                  ? "bg-[#2EF4A6] text-[#0E0E12] hover:bg-[#2EF4A6]/90"
                  : "border-[#2B2B37] text-white hover:bg-[#16161D]",
              )}
            >
              {type}
            </Button>
          ))}
        </div>
      </div>
    </div>
  )

  return (
    <Card>
      <CardHeader className="pb-4">
        <div className="flex items-center justify-between">
          <CardTitle>Gamma Landscape</CardTitle>
        </div>

        {/* Filter Bar */}
        <div className="w-full">
          {/* Mobile: Sheet-based Filters */}
          <div className="block md:hidden">
            <Sheet>
              <SheetTrigger asChild>
                <Button
                  variant="outline"
                  className="w-full justify-between h-10 bg-[#16161D] border-[#2B2B37] text-white hover:bg-[#16161D]/80"
                >
                  <div className="flex items-center">
                    <Filter className="mr-2 h-4 w-4" />
                    <span className="font-medium">Filters</span>
                  </div>
                  <ChevronDown className="h-4 w-4" />
                </Button>
              </SheetTrigger>
              <SheetContent side="bottom" className="bg-[#0E0E12] border-[#2B2B37] p-6">
                <FilterContent />
              </SheetContent>
            </Sheet>
          </div>

          {/* Desktop: Command Palette Style */}
          <div className="hidden md:flex items-center gap-3 p-3 bg-[#16161D] border border-[#2B2B37] rounded-lg">
            {/* Ticker Selector */}
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium text-white/70 whitespace-nowrap">Ticker:</span>
              <Badge className="bg-[#2EF4A6] text-[#0E0E12] hover:bg-[#2EF4A6]/90 font-semibold px-3 py-1 h-7">
                {selectedTicker}
              </Badge>
              <div className="relative">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setTickerDropdownOpen(!tickerDropdownOpen)}
                  className="h-7 px-2 text-white/70 hover:text-white hover:bg-[#2B2B37]"
                >
                  <ChevronDown className="h-3 w-3" />
                </Button>
                {tickerDropdownOpen && (
                  <div className="absolute top-8 left-0 z-50 bg-[#16161D] border border-[#2B2B37] rounded-md shadow-lg p-2 min-w-[200px]">
                    <div className="grid grid-cols-2 gap-1">
                      {tickers.map((ticker) => (
                        <Button
                          key={ticker.value}
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setSelectedTicker(ticker.value)
                            setTickerDropdownOpen(false)
                          }}
                          className={cn(
                            "h-8 justify-start text-sm",
                            selectedTicker === ticker.value
                              ? "bg-[#2EF4A6] text-[#0E0E12]"
                              : "text-white hover:bg-[#2B2B37]",
                          )}
                        >
                          {ticker.label}
                        </Button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Expiry Selector */}
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium text-white/70 whitespace-nowrap">Expiry:</span>
              <div className="relative">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setExpiryDropdownOpen(!expiryDropdownOpen)}
                  className="h-8 px-3 bg-[#2B2B37] text-white hover:bg-[#2B2B37]/80 font-medium"
                  data-expiry-reset={selectedExpiry === "0dte" ? "true" : undefined}
                >
                  {getExpiryLabel()}
                  <ChevronDown className="ml-1 h-3 w-3" />
                </Button>
                {expiryDropdownOpen && (
                  <div className="absolute top-9 left-0 z-50 bg-[#16161D] border border-[#2B2B37] rounded-md shadow-lg p-1 min-w-[120px]">
                    {expiryDates.map((expiry) => (
                      <Button
                        key={expiry.value}
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setSelectedExpiry(expiry.value)
                          setExpiryDropdownOpen(false)
                        }}
                        className={cn(
                          "w-full h-8 justify-start text-sm",
                          selectedExpiry === expiry.value
                            ? "bg-[#2EF4A6] text-[#0E0E12]"
                            : "text-white hover:bg-[#2B2B37]",
                        )}
                      >
                        {expiry.label}
                      </Button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Contract Type Ghost Buttons */}
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium text-white/70 whitespace-nowrap">Type:</span>
              <div className="flex">
                {["calls", "both", "puts"].map((type, index) => (
                  <Button
                    key={type}
                    variant="ghost"
                    size="sm"
                    onClick={() => setContractType(type)}
                    className={cn(
                      "h-8 px-4 font-semibold text-xs uppercase transition-all duration-150",
                      index === 0 && "rounded-r-none",
                      index === 1 && "rounded-none border-x-0",
                      index === 2 && "rounded-l-none",
                      contractType === type
                        ? "bg-[#2EF4A6] text-[#0E0E12] hover:bg-[#2EF4A6]/90"
                        : "bg-[#2B2B37] text-white hover:bg-[#2B2B37]/80 border border-[#2B2B37]",
                    )}
                  >
                    {type}
                  </Button>
                ))}
              </div>
            </div>

            {/* Live Data Badge */}
            <div className="ml-auto">
              <Badge
                className={cn(
                  "font-semibold text-xs px-3 py-1 h-7 transition-all duration-150",
                  isLiveData
                    ? "bg-[#2EF4A6]/20 text-[#2EF4A6] border border-[#2EF4A6]/30"
                    : "bg-[#2B2B37] text-white/70 border border-[#2B2B37]",
                )}
                aria-live="polite"
              >
                <div
                  className={cn(
                    "w-2 h-2 rounded-full mr-2 transition-all duration-150",
                    isLiveData ? "bg-[#2EF4A6] animate-pulse" : "bg-white/30",
                  )}
                />
                Live Data
              </Badge>
            </div>
          </div>
        </div>
      </CardHeader>

      <CardContent>
        <div className="space-y-4">
          {/* Key Insights */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 bg-muted/30 rounded-lg">
            <div className="text-center">
              <div className="text-2xl font-bold text-blue-600">{data.spotPrice.toFixed(2)}</div>
              <div className="text-sm text-gray-300">Current Spot Price</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-purple-600">
                {hasData ? data.strikes[data.totalGamma.indexOf(Math.max(...data.totalGamma))] : "N/A"}
              </div>
              <div className="text-sm text-gray-300">Max Gamma Strike (Wall)</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-green-600">
                ${hasData ? Math.max(...data.totalGamma).toFixed(1) : "0.0"}M
              </div>
              <div className="text-sm text-gray-300">Peak Gamma Exposure</div>
            </div>
          </div>

          {/* Tab Navigation */}
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className="grid w-full grid-cols-2 bg-[#16161D] border border-[#2B2B37]">
              <TabsTrigger
                value="bars"
                className="data-[state=active]:bg-[#2EF4A6] data-[state=active]:text-[#0E0E12] text-white/70 font-medium"
              >
                <BarChart3 className="w-4 h-4 mr-2" />
                Bars
              </TabsTrigger>
              <TabsTrigger
                value="line"
                className="data-[state=active]:bg-[#2EF4A6] data-[state=active]:text-[#0E0E12] text-white/70 font-medium"
              >
                <TrendingUp className="w-4 h-4 mr-2" />
                Line Profile
              </TabsTrigger>
            </TabsList>

            <TabsContent value="bars" className="mt-4">
              <div ref={barChartRef} style={{ width: "100%", height: "450px" }} />
            </TabsContent>

            <TabsContent value="line" className="mt-4">
              <div ref={lineChartRef} style={{ width: "100%", height: "450px" }} />
            </TabsContent>
          </Tabs>

          {/* Chart Description */}
          <div className="text-sm text-gray-300 space-y-2">
            {activeTab === "bars" ? (
              <p>
                <strong>Gamma Landscape Analysis:</strong> This chart shows dealer gamma exposure across strike prices
                for {selectedTicker}. High gamma exposure indicates potential "pin risk" where price may gravitate
                toward these levels.
              </p>
            ) : (
              <p>
                <strong>Cumulative Net Gamma Profile:</strong> This line chart shows the running sum of net gamma (calls
                - puts) across strikes for {selectedTicker}. Purple indicates net positive gamma exposure, orange
                indicates net negative. Zero crossings show where dealer positioning flips.
              </p>
            )}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <strong>Key Indicators:</strong>
                <ul className="list-disc list-inside mt-1 space-y-1 text-gray-300">
                  <li>
                    <span className="text-blue-400">Blue {activeTab === "bars" ? "dashed" : "dotted"} line:</span>{" "}
                    Current spot price
                  </li>
                  {activeTab === "bars" ? (
                    <>
                      <li>
                        <span className="text-purple-400">Purple marker:</span> Maximum gamma exposure (wall)
                      </li>
                      {(contractType === "calls" || contractType === "both") && (
                        <li>
                          <span className="text-[#2EF4A6]">Green bars:</span> Call gamma exposure
                        </li>
                      )}
                      {(contractType === "puts" || contractType === "both") && (
                        <li>
                          <span className="text-[#FF5C5C]">Red bars:</span> Put gamma exposure
                        </li>
                      )}
                    </>
                  ) : (
                    <>
                      <li>
                        <span className="text-purple-400">Purple line:</span> Net positive gamma exposure
                      </li>
                      <li>
                        <span className="text-orange-400">Orange line:</span> Net negative gamma exposure
                      </li>
                      <li>
                        <span className="text-gray-400">Grey markers:</span> Gamma flip points (zero crossings)
                      </li>
                    </>
                  )}
                </ul>
              </div>
              <div>
                <strong>Trading Implications:</strong>
                <ul className="list-disc list-inside mt-1 space-y-1 text-gray-300">
                  {activeTab === "bars" ? (
                    <>
                      <li>High gamma = potential price magnet/pin risk</li>
                      <li>Negative gamma = volatility expansion zone</li>
                      <li>Distance from spot = breakout potential</li>
                      <li>OI concentration = liquidity/resistance levels</li>
                    </>
                  ) : (
                    <>
                      <li>Positive cumulative γ = dealers net short gamma</li>
                      <li>Negative cumulative γ = dealers net long gamma</li>
                      <li>Zero crossings = key inflection points</li>
                      <li>Steep slopes = concentrated gamma exposure</li>
                    </>
                  )}
                </ul>
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
