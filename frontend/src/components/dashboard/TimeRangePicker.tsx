"use client"

import { useRouter, useSearchParams } from "next/navigation"
import { cn } from "@/lib/utils"

export type TimeRange = "1h" | "6h" | "24h" | "7d" | "30d" | "custom"

interface TimeRangePickerProps {
  className?: string
  onChange?: (range: TimeRange) => void
}

const timeRanges: { value: TimeRange; label: string }[] = [
  { value: "1h", label: "1h" },
  { value: "6h", label: "6h" },
  { value: "24h", label: "24h" },
  { value: "7d", label: "7d" },
  { value: "30d", label: "30d" },
]

export function TimeRangePicker({ className, onChange }: TimeRangePickerProps) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const currentRange = (searchParams.get("range") as TimeRange) || "24h"

  const handleSelect = (range: TimeRange) => {
    const params = new URLSearchParams(searchParams.toString())
    params.set("range", range)
    router.push(`?${params.toString()}`)
    onChange?.(range)
  }

  return (
    <div className={cn("flex items-center gap-1 p-1 bg-muted rounded-lg", className)}>
      {timeRanges.map((range) => (
        <button
          key={range.value}
          onClick={() => handleSelect(range.value)}
          className={cn(
            "px-3 py-1.5 text-sm font-medium rounded-md transition-colors",
            currentRange === range.value
              ? "bg-background text-foreground shadow-sm"
              : "text-muted-foreground hover:text-foreground"
          )}
        >
          {range.label}
        </button>
      ))}
    </div>
  )
}
