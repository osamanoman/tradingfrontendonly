import { OIProfileHeatmap } from "@/components/open-interest/oi-profile-heatmap"
import { OIChangeTable } from "@/components/open-interest/oi-change-table"
import { OIDistributionCurve } from "@/components/open-interest/oi-distribution-curve"
import { FilterProvider, PageFilters } from "@/components/filters/page-filters"

export default function OpenInterestPage() {
  return (
    <FilterProvider defaultTickers={["SPX", "NDX"]} defaultExpiry="all" defaultContractType="both">
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-3xl font-bold tracking-tight">Open Interest Analysis</h1>
        </div>

        <PageFilters showTickerFilter={true} showExpiryFilter={true} showContractTypeFilter={true} />

        <div className="space-y-6">
          <OIProfileHeatmap />
          <OIChangeTable />
          <OIDistributionCurve />
        </div>
      </div>
    </FilterProvider>
  )
}
