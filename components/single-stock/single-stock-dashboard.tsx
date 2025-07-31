import { GammaExposureChart } from "./gamma-exposure-chart"
import { OptionsChainSnapshot } from "./options-chain-snapshot"
import { IntradayFlowAnalysis } from "./intraday-flow-analysis"

export function SingleStockDashboard() {
  return (
    <div className="space-y-6">
      <GammaExposureChart />

      <OptionsChainSnapshot />

      <IntradayFlowAnalysis />
    </div>
  )
}
