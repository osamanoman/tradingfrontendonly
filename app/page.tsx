import { MarketSummaryTable } from "@/components/dashboard/market-summary-table"
import { GammaLandscapeChart } from "@/components/dashboard/gamma-landscape-chart"
import { OpenInterestHeatmap } from "@/components/dashboard/open-interest-heatmap"
import { ExpiryCalendar } from "@/components/dashboard/expiry-calendar"

export default function DashboardPage() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold tracking-tight">Market Overview</h1>
        <div className="flex items-center space-x-2">
          <span className="text-sm text-muted-foreground">Last updated: 2 minutes ago</span>
          <div className="h-2 w-2 bg-green-500 rounded-full animate-pulse"></div>
        </div>
      </div>

      <div className="space-y-6">
        <MarketSummaryTable />
        <GammaLandscapeChart />
        <OpenInterestHeatmap />
        <ExpiryCalendar />
      </div>
    </div>
  )
}
