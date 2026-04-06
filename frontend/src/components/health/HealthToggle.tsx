"use client"

import { useState, useEffect } from "react"
import { BarChart3, Heart } from "lucide-react"
import { cn } from "@/lib/utils"
import { useRouter, usePathname } from "next/navigation"

const STORAGE_KEY = "drift-view-preference"

type ViewMode = "technical" | "health"

export function HealthToggle() {
  const router = useRouter()
  const pathname = usePathname()
  const [viewMode, setViewMode] = useState<ViewMode>("health")

  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY)
    if (stored === "technical" || stored === "health") {
      setViewMode(stored)
    }
  }, [])

  const handleToggle = (mode: ViewMode) => {
    setViewMode(mode)
    localStorage.setItem(STORAGE_KEY, mode)
    
    if (mode === "technical" && pathname === "/health") {
      router.push("/dashboard")
    } else if (mode === "health" && pathname === "/dashboard") {
      router.push("/health")
    }
  }

  return (
    <div className="flex items-center gap-1 p-1 bg-muted rounded-lg">
      <button
        onClick={() => handleToggle("technical")}
        className={cn(
          "flex items-center gap-2 px-3 py-1.5 text-sm font-medium rounded-md transition-colors",
          viewMode === "technical"
            ? "bg-background text-foreground shadow-sm"
            : "text-muted-foreground hover:text-foreground"
        )}
      >
        <BarChart3 className="h-4 w-4" />
        Technical
      </button>
      <button
        onClick={() => handleToggle("health")}
        className={cn(
          "flex items-center gap-2 px-3 py-1.5 text-sm font-medium rounded-md transition-colors",
          viewMode === "health"
            ? "bg-background text-foreground shadow-sm"
            : "text-muted-foreground hover:text-foreground"
        )}
      >
        <Heart className="h-4 w-4" />
        Health
      </button>
    </div>
  )
}
