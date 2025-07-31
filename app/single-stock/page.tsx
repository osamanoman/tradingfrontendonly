import { TickerSelector } from "@/components/single-stock/ticker-selector"
import { SingleStockDashboard } from "@/components/single-stock/single-stock-dashboard"
import { FilterProvider } from "@/components/filters/page-filters"

export default function SingleStockPage() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold tracking-tight">Single Stock/ETF Analysis</h1>
        <TickerSelector />
      </div>

      <FilterProvider defaultTickers={["SPY"]} defaultExpiry="0dte" defaultContractType="both">
        <SingleStockDashboard />
      </FilterProvider>
    </div>
  )
}
