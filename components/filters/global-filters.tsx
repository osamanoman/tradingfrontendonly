"use client"

import { useState } from "react"
import { Check, ChevronDown, ChevronsUpDown, X } from "lucide-react"
import { format } from "date-fns"
import { CalendarIcon } from "lucide-react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Badge } from "@/components/ui/badge"

// Available tickers
const tickers = [
  { value: "SPX", label: "SPX - S&P 500 Index" },
  { value: "NDX", label: "NDX - Nasdaq 100 Index" },
  { value: "RUT", label: "RUT - Russell 2000 Index" },
  { value: "SPY", label: "SPY - SPDR S&P 500 ETF" },
  { value: "QQQ", label: "QQQ - Invesco QQQ Trust" },
  { value: "IWM", label: "IWM - iShares Russell 2000 ETF" },
  { value: "AAPL", label: "AAPL - Apple Inc." },
  { value: "MSFT", label: "MSFT - Microsoft Corporation" },
  { value: "AMZN", label: "AMZN - Amazon.com Inc." },
  { value: "GOOGL", label: "GOOGL - Alphabet Inc." },
  { value: "TSLA", label: "TSLA - Tesla Inc." },
  { value: "NVDA", label: "NVDA - NVIDIA Corporation" },
  { value: "META", label: "META - Meta Platforms Inc." },
]

// Available expiry dates
const expiryDates = [
  { value: "2024-06-28", label: "Jun 28, 2024 (0DTE)" },
  { value: "2024-07-05", label: "Jul 05, 2024 (Weekly)" },
  { value: "2024-07-12", label: "Jul 12, 2024 (Weekly)" },
  { value: "2024-07-19", label: "Jul 19, 2024 (Monthly)" },
  { value: "2024-08-16", label: "Aug 16, 2024 (Monthly)" },
  { value: "2024-09-20", label: "Sep 20, 2024 (Monthly)" },
  { value: "2024-12-20", label: "Dec 20, 2024 (Quarterly)" },
]

export function GlobalFilters() {
  const [selectedTickers, setSelectedTickers] = useState<string[]>(["SPX", "NDX"])
  const [tickersOpen, setTickersOpen] = useState(false)
  const [selectedExpiry, setSelectedExpiry] = useState<string>("2024-06-28")
  const [expiryOpen, setExpiryOpen] = useState(false)
  const [date, setDate] = useState<Date | undefined>(new Date())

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
    <div className="flex items-center space-x-4">
      {/* Ticker Multiselect */}
      <div className="flex flex-col">
        <Popover open={tickersOpen} onOpenChange={setTickersOpen}>
          <PopoverTrigger asChild>
            <Button
              variant="outline"
              role="combobox"
              aria-expanded={tickersOpen}
              className="justify-between min-w-[180px]"
            >
              <span className="truncate">
                {selectedTickers.length > 0
                  ? `${selectedTickers.length} ticker${selectedTickers.length > 1 ? "s" : ""}`
                  : "Select tickers..."}
              </span>
              <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-[300px] p-0">
            <Command>
              <CommandInput placeholder="Search tickers..." />
              <CommandList>
                <CommandEmpty>No ticker found.</CommandEmpty>
                <CommandGroup>
                  {tickers.map((ticker) => (
                    <CommandItem key={ticker.value} value={ticker.value} onSelect={() => toggleTicker(ticker.value)}>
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
          <div className="flex flex-wrap gap-1 mt-2">
            {selectedTickers.map((ticker) => (
              <Badge key={ticker} variant="secondary" className="text-xs">
                {ticker}
                <X className="ml-1 h-3 w-3 cursor-pointer" onClick={() => removeTicker(ticker)} />
              </Badge>
            ))}
          </div>
        )}
      </div>

      {/* Expiry Date Selector */}
      <div>
        <Popover open={expiryOpen} onOpenChange={setExpiryOpen}>
          <PopoverTrigger asChild>
            <Button
              variant="outline"
              role="combobox"
              aria-expanded={expiryOpen}
              className="justify-between min-w-[180px]"
            >
              {selectedExpiry
                ? expiryDates.find((expiry) => expiry.value === selectedExpiry)?.label
                : "Select expiry..."}
              <ChevronDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-[300px] p-0">
            <Command>
              <CommandInput placeholder="Search expiry dates..." />
              <CommandList>
                <CommandEmpty>No expiry date found.</CommandEmpty>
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
                        className={cn("mr-2 h-4 w-4", selectedExpiry === expiry.value ? "opacity-100" : "opacity-0")}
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

      {/* Date Picker */}
      <div>
        <Popover>
          <PopoverTrigger asChild>
            <Button
              variant="outline"
              className={cn("justify-start text-left font-normal", !date && "text-muted-foreground")}
            >
              <CalendarIcon className="mr-2 h-4 w-4" />
              {date ? format(date, "PPP") : <span>Pick a date</span>}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0">
            <Calendar mode="single" selected={date} onSelect={setDate} initialFocus />
          </PopoverContent>
        </Popover>
      </div>
    </div>
  )
}
