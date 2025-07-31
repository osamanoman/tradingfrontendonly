/**
 * Page Filters Component - Command Palette Style
 *
 * Redesigned as a compact command palette with pill-style multi-selects
 * and ghost buttons. Features live data status and responsive behavior.
 */

"use client"

import { createContext, useContext, useState, type ReactNode } from "react"
import { X, Filter, ChevronDown } from "lucide-react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet"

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

// Filter Context Interface
interface FilterContextType {
  selectedTickers: string[]
  setSelectedTickers: (tickers: string[]) => void
  selectedExpiry: string
  setSelectedExpiry: (expiry: string) => void
  contractType: string
  setContractType: (type: string) => void
  isLiveData: boolean
  setIsLiveData: (live: boolean) => void
}

interface FilterProviderProps {
  children: ReactNode
  defaultTickers?: string[]
  defaultExpiry?: string
  defaultContractType?: string
}

interface PageFiltersProps {
  showTickerFilter?: boolean
  showExpiryFilter?: boolean
  showContractTypeFilter?: boolean
  className?: string
}

// Create the filter context
const FilterContext = createContext<FilterContextType | undefined>(undefined)

export function FilterProvider({
  children,
  defaultTickers = ["SPX"],
  defaultExpiry = "0dte",
  defaultContractType = "both",
}: FilterProviderProps) {
  const [selectedTickers, setSelectedTickers] = useState<string[]>(defaultTickers)
  const [selectedExpiry, setSelectedExpiry] = useState<string>(defaultExpiry)
  const [contractType, setContractType] = useState<string>(defaultContractType)
  const [isLiveData, setIsLiveData] = useState<boolean>(true)

  const value: FilterContextType = {
    selectedTickers,
    setSelectedTickers,
    selectedExpiry,
    setSelectedExpiry,
    contractType,
    setContractType,
    isLiveData,
    setIsLiveData,
  }

  return <FilterContext.Provider value={value}>{children}</FilterContext.Provider>
}

export function useFilters(): FilterContextType {
  const context = useContext(FilterContext)
  if (context === undefined) {
    throw new Error("useFilters must be used within a FilterProvider")
  }
  return context
}

export function PageFilters({
  showTickerFilter = true,
  showExpiryFilter = true,
  showContractTypeFilter = false,
  className = "",
}: PageFiltersProps) {
  const {
    selectedTickers,
    setSelectedTickers,
    selectedExpiry,
    setSelectedExpiry,
    contractType,
    setContractType,
    isLiveData,
  } = useFilters()

  const [tickerDropdownOpen, setTickerDropdownOpen] = useState(false)
  const [expiryDropdownOpen, setExpiryDropdownOpen] = useState(false)

  const toggleTicker = (ticker: string) => {
    if (selectedTickers.includes(ticker)) {
      setSelectedTickers(selectedTickers.filter((t) => t !== ticker))
    } else {
      setSelectedTickers([...selectedTickers, ticker])
    }
  }

  const removeTicker = (ticker: string) => {
    setSelectedTickers(selectedTickers.filter((t) => t !== ticker))
  }

  const getExpiryLabel = () => {
    return expiryDates.find((exp) => exp.value === selectedExpiry)?.label || "Select Expiry"
  }

  // Mobile Filter Content
  const FilterContent = () => (
    <div className="space-y-6">
      {/* Mobile Ticker Filter */}
      {showTickerFilter && (
        <div className="space-y-3">
          <label className="text-sm font-semibold text-white">Tickers</label>
          <div className="grid grid-cols-3 gap-2">
            {tickers.map((ticker) => (
              <Button
                key={ticker.value}
                variant={selectedTickers.includes(ticker.value) ? "default" : "outline"}
                size="sm"
                onClick={() => toggleTicker(ticker.value)}
                className={cn(
                  "h-9 text-sm font-medium transition-all duration-150",
                  selectedTickers.includes(ticker.value)
                    ? "bg-[#2EF4A6] text-[#0E0E12] hover:bg-[#2EF4A6]/90"
                    : "border-[#2B2B37] text-white hover:bg-[#16161D]",
                )}
              >
                {ticker.label}
              </Button>
            ))}
          </div>
        </div>
      )}

      {/* Mobile Expiry Filter */}
      {showExpiryFilter && (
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
      )}

      {/* Mobile Contract Type Filter */}
      {showContractTypeFilter && (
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
      )}
    </div>
  )

  return (
    <div className={cn("w-full", className)}>
      {/* Mobile: Sheet-based Filters */}
      <div className="block md:hidden">
        <Sheet>
          <SheetTrigger asChild>
            <Button
              variant="outline"
              className="w-full justify-between h-12 bg-[#16161D] border-[#2B2B37] text-white hover:bg-[#16161D]/80"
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
      <div className="hidden md:flex items-center gap-3 p-4 bg-[#16161D] border border-[#2B2B37] rounded-lg">
        {/* Ticker Pills */}
        {showTickerFilter && (
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium text-white/70 whitespace-nowrap">Tickers:</span>
            <div className="flex items-center gap-1">
              {selectedTickers.map((ticker) => (
                <Badge
                  key={ticker}
                  className="bg-[#2EF4A6] text-[#0E0E12] hover:bg-[#2EF4A6]/90 font-semibold px-3 py-1 h-7"
                >
                  {ticker}
                  <X
                    className="ml-1 h-3 w-3 cursor-pointer hover:text-[#0E0E12]/70"
                    onClick={() => removeTicker(ticker)}
                  />
                </Badge>
              ))}
              <div className="relative">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setTickerDropdownOpen(!tickerDropdownOpen)}
                  className="h-7 px-2 text-white/70 hover:text-white hover:bg-[#2B2B37]"
                >
                  <span className="text-lg">+</span>
                </Button>
                {tickerDropdownOpen && (
                  <div className="absolute top-8 left-0 z-50 bg-[#16161D] border border-[#2B2B37] rounded-md shadow-lg p-2 min-w-[200px]">
                    <div className="grid grid-cols-2 gap-1">
                      {tickers
                        .filter((t) => !selectedTickers.includes(t.value))
                        .map((ticker) => (
                          <Button
                            key={ticker.value}
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              toggleTicker(ticker.value)
                              setTickerDropdownOpen(false)
                            }}
                            className="h-8 justify-start text-white hover:bg-[#2B2B37]"
                          >
                            {ticker.label}
                          </Button>
                        ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Expiry Selector */}
        {showExpiryFilter && (
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium text-white/70 whitespace-nowrap">Expiry:</span>
            <div className="relative">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setExpiryDropdownOpen(!expiryDropdownOpen)}
                className="h-8 px-3 bg-[#2B2B37] text-white hover:bg-[#2B2B37]/80 font-medium"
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
        )}

        {/* Contract Type Ghost Buttons */}
        {showContractTypeFilter && (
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
        )}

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
  )
}
