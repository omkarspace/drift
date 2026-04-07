"use client"

import { useState } from "react"
import { cn } from "@/lib/utils"

export function HealthToggle() {
  const [viewMode, setViewMode] = useState<"technical" | "health">("health")

  return (
    <div className="flex items-center gap-1 p-1 bg-muted rounded-lg">
      <button
        onClick={() => setViewMode("technical")}
        className={cn(
          "flex items-center gap-2 px-3 py-1.5 text-sm font-medium rounded-md transition-colors",
          viewMode === "technical"
            ? "bg-background text-foreground shadow-sm"
            : "text-muted-foreground hover:text-foreground"
        )}
      >
        Technical
      </button>
      <button
        onClick={() => setViewMode("health")}
        className={cn(
          "flex items-center gap-2 px-3 py-1.5 text-sm font-medium rounded-md transition-colors",
          viewMode === "health"
            ? "bg-background text-foreground shadow-sm"
            : "text-muted-foreground hover:text-foreground"
        )}
      >
        Health
      </button>
    </div>
  )
}