"use client"

import { useState } from "react"
import { Calendar, Clock, ChevronDown } from "lucide-react"
import { cn } from "@/lib/utils"

export type TimeRange = "5m" | "15m" | "30m" | "1h" | "3h" | "6h" | "12h" | "24h" | "7d" | "30d"

interface TimeRangeSelectorProps {
  value: TimeRange
  onChange: (range: TimeRange) => void
  className?: string
}

const timeRanges: { value: TimeRange; label: string; description: string }[] = [
  { value: "5m", label: "Last 5 minutes", description: "5m" },
  { value: "15m", label: "Last 15 minutes", description: "15m" },
  { value: "30m", label: "Last 30 minutes", description: "30m" },
  { value: "1h", label: "Last 1 hour", description: "1h" },
  { value: "3h", label: "Last 3 hours", description: "3h" },
  { value: "6h", label: "Last 6 hours", description: "6h" },
  { value: "12h", label: "Last 12 hours", description: "12h" },
  { value: "24h", label: "Last 24 hours", description: "24h" },
  { value: "7d", label: "Last 7 days", description: "7d" },
  { value: "30d", label: "Last 30 days", description: "30d" },
]

export function TimeRangeSelector({ value, onChange, className }: TimeRangeSelectorProps) {
  const [isOpen, setIsOpen] = useState(false)

  const selectedRange = timeRanges.find(r => r.value === value)

  return (
    <div className={cn("relative", className)}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        aria-expanded={isOpen}
        aria-haspopup="listbox"
        aria-label={`Select time range, currently ${selectedRange?.label || "not selected"}`}
        className={cn(
          "flex items-center gap-2 px-3 py-3 min-h-[44px] text-sm font-medium",
          "bg-card border border-border rounded-lg",
          "hover:bg-muted transition-colors",
          "focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 focus:ring-offset-background"
        )}
      >
        <Clock className="h-4 w-4 text-muted-foreground" />
        <span>{selectedRange?.label || "Select time range"}</span>
        <ChevronDown className={cn(
          "h-4 w-4 text-muted-foreground transition-transform",
          isOpen && "rotate-180"
        )} />
      </button>

      {isOpen && (
        <>
          <div 
            className="fixed inset-0 z-40" 
            onClick={() => setIsOpen(false)} 
          />
          <div className={cn(
            "absolute right-0 top-full mt-2 z-50",
            "w-56 bg-card border border-border rounded-lg shadow-lg",
            "overflow-hidden"
          )}>
            <div className="py-1 max-h-80 overflow-y-auto" role="listbox">
              {timeRanges.map((range) => (
                <button
                  key={range.value}
                  role="option"
                  aria-selected={value === range.value}
                  onClick={() => {
                    onChange(range.value)
                    setIsOpen(false)
                  }}
                  className={cn(
                    "w-full flex items-center justify-between px-4 py-3 min-h-[44px] text-sm",
                    "hover:bg-muted transition-colors",
                    value === range.value 
                      ? "bg-primary/10 text-primary" 
                      : "text-foreground"
                  )}
                >
                  <span>{range.label}</span>
                  <span className="text-xs text-muted-foreground">
                    {range.description}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  )
}

// Helper function to convert time range to Unix timestamps
export function getTimeRangeParams(range: TimeRange): { start: number; end: number; step: string } {
  const now = Math.floor(Date.now() / 1000)
  let start: number
  let step: string

  switch (range) {
    case "5m":
      start = now - 5 * 60
      step = "15s"
      break
    case "15m":
      start = now - 15 * 60
      step = "30s"
      break
    case "30m":
      start = now - 30 * 60
      step = "1m"
      break
    case "1h":
      start = now - 60 * 60
      step = "1m"
      break
    case "3h":
      start = now - 3 * 60 * 60
      step = "2m"
      break
    case "6h":
      start = now - 6 * 60 * 60
      step = "5m"
      break
    case "12h":
      start = now - 12 * 60 * 60
      step = "5m"
      break
    case "24h":
      start = now - 24 * 60 * 60
      step = "10m"
      break
    case "7d":
      start = now - 7 * 24 * 60 * 60
      step = "1h"
      break
    case "30d":
      start = now - 30 * 24 * 60 * 60
      step = "4h"
      break
    default:
      start = now - 60 * 60
      step = "1m"
  }

  return { start, end: now, step }
}
