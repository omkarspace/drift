"use client"

import { cn } from "@/lib/utils"

interface CustomMetricsPanelProps {
  className?: string
}

export function CustomMetricsPanel({ className }: CustomMetricsPanelProps) {
  return (
    <div className={cn("space-y-4", className)}>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <h2 className="text-lg font-semibold">Custom Metrics</h2>
        </div>
      </div>

      <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
        <p>No custom metrics defined</p>
        <p className="text-xs">Create one to monitor specific thresholds</p>
      </div>
    </div>
  )
}