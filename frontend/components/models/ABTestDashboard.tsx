"use client"

import { cn } from "@/lib/utils"

interface ABTestDashboardProps {
  className?: string
}

export function ABTestDashboard({ className }: ABTestDashboardProps) {
  return (
    <div className={cn("space-y-4", className)}>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <h2 className="text-lg font-semibold">A/B Testing</h2>
        </div>
      </div>

      <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
        <p>No A/B experiments yet</p>
        <p className="text-xs">Create one to compare model versions</p>
      </div>
    </div>
  )
}