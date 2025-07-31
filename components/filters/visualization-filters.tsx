"use client"

import { useState } from "react"
import { Check, ChevronsUpDown, X, Filter } from "lucide-react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Badge } from "@/components/ui/badge"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"

// Available tickers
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

// Available expiry dates
const expiryDates = [
  { value: "0dte", label: "0DTE (Today)" },
  { value: "2024-06-28", label: "Jun 28, 2024" },
  { value: "2024-07-05", label: "Jul 05, 2024" },
  { value: "2024-07-19", label: "Jul 19, 2024" },
  { value: "2024-08-16", label: "Aug 16, 2024" },
  { value: "all", label: "All Expiries" },
]

interface VisualizationFiltersProps {
  showTickerFilter?: boolean
  showExpiryFilter?: boolean
  showContractTypeFilter?: boolean
  defaultTickers?: string[]
  defaultExpiry?: string
  className?: string
}

export function VisualizationFilters({
  showTickerFilter = true,
  showExpiryFilter = true,
  showContractTypeFilter = false,
  defaultTickers = ["SPX"],
  defaultExpiry = "0dte",
  className = "",
}: VisualizationFiltersProps) {
  const [selectedTickers, setSelectedTickers] = useState<string[]>(defaultTickers)
  const [tickersOpen, setTickersOpen] = useState(false)
  const [selectedExpiry, setSelectedExpiry] = useState<string>(defaultExpiry)
  const [expiryOpen, setExpiryOpen] = useState(false)
  const [contractType, setContractType] = useState<string>("both")
  const [isCollapsed, setIsCollapsed] = useState(false)

  // Handle ticker selection/deselection
  const toggleTicker = (ticker: string) => {
    if (selectedTickers.includes(ticker)) {
      setSelectedTickers(selectedTickers.filter((t) => t !== ticker))
    } else {
      setSelectedTickers([...selectedTickers, ticker])
    }
  }

  // Remove a ticker from selection
  const removeTicker = (ticker: string) => {
    setSelectedTickers(selectedTickers.filter((t) => t !== ticker))
  }

  return (
    <div className={cn("w-full", className)}>
      {/* Mobile: Collapsible Filters */}
      <div className="block lg:hidden">
        <Collapsible open={!isCollapsed} onOpenChange={(open) => setIsCollapsed(!open)}>
          <CollapsibleTrigger asChild>
            <Button variant="outline" className="w-full justify-between mb-3">
              <div className="flex items-center">
                <Filter className="mr-2 h-4 w-4" />
                Filters
              </div>
              <ChevronsUpDown className="h-4 w-4" />
            </Button>
          </CollapsibleTrigger>
          <CollapsibleContent>
            <div className="space-y-4 p-4 bg-muted/30 rounded-lg border">
              {/* Mobile Ticker Filter */}
              {showTickerFilter && (
                <div className="space-y-2">
                  <label className="text-sm font-medium text-muted-foreground">Tickers:</label>
                  <Popover open={tickersOpen} onOpenChange={setTickersOpen}>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        role="combobox"
                        aria-expanded={tickersOpen}
                        className="w-full justify-between"
                      >
                        <span className="truncate">
                          {selectedTickers.length > 0
                            ? selectedTickers.length === 1
                              ? selectedTickers[0]
                              : `${selectedTickers.length} selected`
                            : "Select..."}
                        </span>
                        <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-full p-0">
                      <Command>
                        <CommandInput placeholder="Search tickers..." className="h-9" />
                        <CommandList>
                          <CommandEmpty>No ticker found.</CommandEmpty>
                          <CommandGroup>
                            {tickers.map((ticker) => (
                              <CommandItem
                                key={ticker.value}
                                value={ticker.value}
                                onSelect={() => toggleTicker(ticker.value)}
                              >
                                <Check
                                  className={cn(
                                    "mr-2 h-4 w-4",
                                    selectedTickers.includes(ticker.value) ? "opacity-100" : "opacity-0",
                                  )}
                                />
                                {ticker.label}
                              </CommandItem>
                            ))}
                          </CommandGroup>
                        </CommandList>
                      </Command>
                    </PopoverContent>
                  </Popover>

                  {/* Selected Ticker Badges */}
                  {selectedTickers.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {selectedTickers.map((ticker) => (
                        <Badge key={ticker} variant="secondary" className="text-xs">
                          {ticker}
                          <X className="ml-1 h-3 w-3 cursor-pointer" onClick={() => removeTicker(ticker)} />
                        </Badge>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Mobile Expiry Filter */}
              {showExpiryFilter && (
                <div className="space-y-2">
                  <label className="text-sm font-medium text-muted-foreground">Expiry:</label>
                  <Popover open={expiryOpen} onOpenChange={setExpiryOpen}>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        role="combobox"
                        aria-expanded={expiryOpen}
                        className="w-full justify-between"
                      >
                        {selectedExpiry
                          ? expiryDates.find((expiry) => expiry.value === selectedExpiry)?.label
                          : "Select..."}
                        <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-full p-0">
                      <Command>
                        <CommandList>
                          <CommandGroup>
                            {expiryDates.map((expiry) => (
                              <CommandItem
                                key={expiry.value}
                                value={expiry.value}
                                onSelect={() => {
                                  setSelectedExpiry(expiry.value)
                                  setExpiryOpen(false)
                                }}
                              >
                                <Check
                                  className={cn(
                                    "mr-2 h-4 w-4",
                                    selectedExpiry === expiry.value ? "opacity-100" : "opacity-0",
                                  )}
                                />
                                {expiry.label}
                              </CommandItem>
                            ))}
                          </CommandGroup>
                        </CommandList>
                      </Command>
                    </PopoverContent>
                  </Popover>
                </div>
              )}

              {/* Mobile Contract Type Filter */}
              {showContractTypeFilter && (
                <div className="space-y-2">
                  <label className="text-sm font-medium text-muted-foreground">Contract Type:</label>
                  <div className="grid grid-cols-3 gap-1">
                    <Button
                      variant={contractType === "calls" ? "default" : "outline"}
                      size="sm"
                      onClick={() => setContractType("calls")}
                      className="text-xs"
                    >
                      Calls
                    </Button>
                    <Button
                      variant={contractType === "both" ? "default" : "outline"}
                      size="sm"
                      onClick={() => setContractType("both")}
                      className="text-xs"
                    >
                      Both
                    </Button>
                    <Button
                      variant={contractType === "puts" ? "default" : "outline"}
                      size="sm"
                      onClick={() => setContractType("puts")}
                      className="text-xs"
                    >
                      Puts
                    </Button>
                  </div>
                </div>
              )}
            </div>
          </CollapsibleContent>
        </Collapsible>
      </div>

      {/* Desktop: Horizontal Filters */}
      <div className="hidden lg:flex items-center gap-3 p-3 bg-muted/30 rounded-lg border flex-wrap">
        {/* Desktop Ticker Filter */}
        {showTickerFilter && (
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-sm font-medium text-muted-foreground whitespace-nowrap">Tickers:</span>
            <Popover open={tickersOpen} onOpenChange={setTickersOpen}>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  role="combobox"
                  aria-expanded={tickersOpen}
                  className="justify-between min-w-[120px] h-8"
                  size="sm"
                >
                  <span className="truncate">
                    {selectedTickers.length > 0
                      ? selectedTickers.length === 1
                        ? selectedTickers[0]
                        : `${selectedTickers.length} selected`
                      : "Select..."}
                  </span>
                  <ChevronsUpDown className="ml-2 h-3 w-3 shrink-0 opacity-50" />
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-[200px] p-0">
                <Command>
                  <CommandInput placeholder="Search tickers..." className="h-8" />
                  <CommandList>
                    <CommandEmpty>No ticker found.</CommandEmpty>
                    <CommandGroup>
                      {tickers.map((ticker) => (
                        <CommandItem
                          key={ticker.value}
                          value={ticker.value}
                          onSelect={() => toggleTicker(ticker.value)}
                        >
                          <Check
                            className={cn(
                              "mr-2 h-3 w-3",
                              selectedTickers.includes(ticker.value) ? "opacity-100" : "opacity-0",
                            )}
                          />
                          {ticker.label}
                        </CommandItem>
                      ))}
                    </CommandGroup>
                  </CommandList>
                </Command>
              </PopoverContent>
            </Popover>

            {/* Selected Ticker Badges */}
            {selectedTickers.length > 1 && (
              <div className="flex gap-1 flex-wrap">
                {selectedTickers.slice(0, 3).map((ticker) => (
                  <Badge key={ticker} variant="secondary" className="text-xs h-5">
                    {ticker}
                    <X className="ml-1 h-2 w-2 cursor-pointer" onClick={() => removeTicker(ticker)} />
                  </Badge>
                ))}
                {selectedTickers.length > 3 && (
                  <Badge variant="outline" className="text-xs h-5">
                    +{selectedTickers.length - 3}
                  </Badge>
                )}
              </div>
            )}
          </div>
        )}

        {/* Desktop Expiry Filter */}
        {showExpiryFilter && (
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-sm font-medium text-muted-foreground whitespace-nowrap">Expiry:</span>
            <Popover open={expiryOpen} onOpenChange={setExpiryOpen}>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  role="combobox"
                  aria-expanded={expiryOpen}
                  className="justify-between min-w-[120px] h-8"
                  size="sm"
                >
                  <span className="truncate">
                    {selectedExpiry
                      ? expiryDates.find((expiry) => expiry.value === selectedExpiry)?.label
                      : "Select..."}
                  </span>
                  <ChevronsUpDown className="ml-2 h-3 w-3 shrink-0 opacity-50" />
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-[180px] p-0">
                <Command>
                  <CommandList>
                    <CommandGroup>
                      {expiryDates.map((expiry) => (
                        <CommandItem
                          key={expiry.value}
                          value={expiry.value}
                          onSelect={() => {
                            setSelectedExpiry(expiry.value)
                            setExpiryOpen(false)
                          }}
                        >
                          <Check
                            className={cn(
                              "mr-2 h-3 w-3",
                              selectedExpiry === expiry.value ? "opacity-100" : "opacity-0",
                            )}
                          />
                          {expiry.label}
                        </CommandItem>
                      ))}
                    </CommandGroup>
                  </CommandList>
                </Command>
              </PopoverContent>
            </Popover>
          </div>
        )}

        {/* Desktop Contract Type Filter */}
        {showContractTypeFilter && (
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-sm font-medium text-muted-foreground whitespace-nowrap">Type:</span>
            <div className="flex">
              <Button
                variant={contractType === "calls" ? "default" : "outline"}
                size="sm"
                onClick={() => setContractType("calls")}
                className="h-8 rounded-r-none border-r-0"
              >
                Calls
              </Button>
              <Button
                variant={contractType === "both" ? "default" : "outline"}
                size="sm"
                onClick={() => setContractType("both")}
                className="h-8 rounded-none border-r-0"
              >
                Both
              </Button>
              <Button
                variant={contractType === "puts" ? "default" : "outline"}
                size="sm"
                onClick={() => setContractType("puts")}
                className="h-8 rounded-l-none"
              >
                Puts
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
