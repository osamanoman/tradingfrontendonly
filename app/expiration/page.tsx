import { ExpiryBarChart } from "@/components/expiration/expiry-bar-chart"
import { StrikeLevelExpiryHeatmap } from "@/components/expiration/strike-level-expiry-heatmap"
import { FilterProvider, PageFilters } from "@/components/filters/page-filters"

export default function ExpirationPage() {
  return (
    <FilterProvider defaultTickers={["SPX"]} defaultExpiry="all" defaultContractType="both">
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-3xl font-bold tracking-tight">Expiration Risk</h1>
        </div>

        <PageFilters showTickerFilter={true} showExpiryFilter={true} showContractTypeFilter={true} />

        <div className="space-y-6">
          <ExpiryBarChart />
          <StrikeLevelExpiryHeatmap />
        </div>
      </div>
    </FilterProvider>
  )
}
