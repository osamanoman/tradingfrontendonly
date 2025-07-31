import { Badge } from "@/components/ui/badge"
import { BarChart3 } from "lucide-react"

interface PlotlyPlaceholderProps {
  title: string
  description: string
  chartType: string
  xAxis: string
  yAxis: string
  height?: string
}

export function PlotlyPlaceholder({
  title,
  description,
  chartType,
  xAxis,
  yAxis,
  height = "300px",
}: PlotlyPlaceholderProps) {
  return (
    <div
      className="border-2 border-dashed border-gray-600 rounded-lg flex flex-col items-center justify-center p-8 bg-muted/10"
      style={{ height }}
    >
      <BarChart3 className="h-12 w-12 text-gray-400 mb-4" />
      <h3 className="text-lg font-semibold mb-2 text-white">{title}</h3>
      <p className="text-sm text-gray-300 text-center mb-4 max-w-md">{description}</p>
      <div className="flex flex-wrap gap-2 justify-center">
        <Badge variant="outline" className="text-gray-300 border-gray-600">
          {chartType}
        </Badge>
        <Badge variant="outline" className="text-gray-300 border-gray-600">
          X: {xAxis}
        </Badge>
        <Badge variant="outline" className="text-gray-300 border-gray-600">
          Y: {yAxis}
        </Badge>
      </div>
      <div className="mt-4 text-xs text-gray-400">Ready for Plotly.js integration</div>
    </div>
  )
}
