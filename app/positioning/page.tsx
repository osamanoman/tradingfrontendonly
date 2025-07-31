import { GreekExposuresByStrike } from "@/components/positioning/greek-exposures-by-strike"
import { DealerExposureMap } from "@/components/positioning/dealer-exposure-map"
import { MaxPainGammaWallTable } from "@/components/positioning/max-pain-gamma-wall-table"
import { FilterProvider, PageFilters } from "@/components/filters/page-filters"

export default function PositioningPage() {
  return (
    <FilterProvider defaultTickers={["SPX"]} defaultExpiry="0dte" defaultContractType="both">
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-3xl font-bold tracking-tight">Positioning & Greeks</h1>
        </div>

        <PageFilters showTickerFilter={true} showExpiryFilter={true} showContractTypeFilter={true} />

        <div className="space-y-6">
          <GreekExposuresByStrike />
          <DealerExposureMap />
          <MaxPainGammaWallTable />
        </div>
      </div>
    </FilterProvider>
  )
}
