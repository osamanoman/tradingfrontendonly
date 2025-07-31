import { BlockTradesTable } from "@/components/dark-pool/block-trades-table"
import { UnusualTradesScatter } from "@/components/dark-pool/unusual-trades-scatter"
import { FilterProvider, PageFilters } from "@/components/filters/page-filters"

export default function DarkPoolPage() {
  return (
    <FilterProvider defaultTickers={["SPX", "QQQ", "SPY"]} defaultExpiry="all" defaultContractType="both">
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-3xl font-bold tracking-tight">Dark Pool & Block Trades</h1>
        </div>

        <PageFilters showTickerFilter={true} showExpiryFilter={false} showContractTypeFilter={false} />

        <div className="space-y-6">
          <BlockTradesTable />
          <UnusualTradesScatter />
        </div>
      </div>
    </FilterProvider>
  )
}
