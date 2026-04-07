"use client"

import { cn } from "@/lib/utils"

interface SliceDashboardProps {
  className?: string
  timeRange?: string
}

export function SliceDashboard({ className, timeRange = "24h" }: SliceDashboardProps) {
  return (
    <div className={cn("space-y-6", className)}>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <h2 className="text-lg font-semibold">Slice & Fairness Monitoring</h2>
        </div>
      </div>

      <div className="text-center py-8 text-muted-foreground">
        No slice data available
      </div>
    </div>
  )
}