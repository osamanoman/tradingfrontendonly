import { IntradayGreeksChart } from "@/components/flow/intraday-greeks-chart"
import { OptionsVolumeChart } from "@/components/flow/options-volume-chart"
import { LiveFlowTape } from "@/components/flow/live-flow-tape"
import { FilterProvider, PageFilters } from "@/components/filters/page-filters"

export default function FlowPage() {
  return (
    <FilterProvider defaultTickers={["SPX", "NDX"]} defaultExpiry="all" defaultContractType="both">
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-3xl font-bold tracking-tight">Intraday Flow & Tape</h1>
          <div className="flex items-center space-x-2">
            <span className="text-sm text-muted-foreground">Real-time data</span>
            <div className="h-2 w-2 bg-green-500 rounded-full animate-pulse"></div>
          </div>
        </div>

        <PageFilters showTickerFilter={true} showExpiryFilter={true} showContractTypeFilter={true} />

        <div className="space-y-6">
          <IntradayGreeksChart />
          <OptionsVolumeChart />
          <LiveFlowTape />
        </div>
      </div>
    </FilterProvider>
  )
}
