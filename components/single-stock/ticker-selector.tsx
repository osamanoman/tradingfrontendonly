"use client"

import { useState } from "react"
import { Check, ChevronsUpDown } from "lucide-react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"

const tickers = [
  { value: "AAPL", label: "AAPL - Apple Inc." },
  { value: "MSFT", label: "MSFT - Microsoft Corporation" },
  { value: "GOOGL", label: "GOOGL - Alphabet Inc." },
  { value: "AMZN", label: "AMZN - Amazon.com Inc." },
  { value: "TSLA", label: "TSLA - Tesla Inc." },
  { value: "NVDA", label: "NVDA - NVIDIA Corporation" },
  { value: "META", label: "META - Meta Platforms Inc." },
  { value: "QQQ", label: "QQQ - Invesco QQQ Trust" },
  { value: "SPY", label: "SPY - SPDR S&P 500 ETF" },
  { value: "IWM", label: "IWM - iShares Russell 2000 ETF" },
]

export function TickerSelector() {
  const [selectedTicker, setSelectedTicker] = useState("AAPL")
  const [open, setOpen] = useState(false)

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="outline" role="combobox" aria-expanded={open} className="justify-between min-w-[200px]">
          {selectedTicker ? tickers.find((ticker) => ticker.value === selectedTicker)?.label : "Select ticker..."}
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
                <CommandItem
                  key={ticker.value}
                  value={ticker.value}
                  onSelect={() => {
                    setSelectedTicker(ticker.value)
                    setOpen(false)
                  }}
                >
                  <Check
                    className={cn("mr-2 h-4 w-4", selectedTicker === ticker.value ? "opacity-100" : "opacity-0")}
                  />
                  {ticker.label}
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
}
