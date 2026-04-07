"use client"

import { useEffect, useState } from "react"
import { Activity, TrendingUp, TrendingDown, Minus, AlertTriangle } from "lucide-react"

interface ModelHealthScoreProps {
  modelId?: string
  compact?: boolean
}

export function ModelHealthScore({ modelId = "default", compact = false }: ModelHealthScoreProps) {
  const [loading, setLoading] = useState(true)

  const getScoreColor = (score: number) => {
    if (score >= 80) return "text-green-500"
    if (score >= 60) return "text-yellow-500"
    return "text-red-500"
  }

  const getScoreBgColor = (score: number) => {
    if (score >= 80) return "bg-green-500/10"
    if (score >= 60) return "bg-yellow-500/10"
    return "bg-red-500/10"
  }

  if (loading) {
    return (
      <div className="flex items-center gap-2">
        <div className="w-8 h-8 rounded-full border-2 border-primary/30 border-t-primary animate-spin" />
        <span className="text-sm text-muted-foreground">Loading...</span>
      </div>
    )
  }

  if (compact) {
    return (
      <div className="flex items-center gap-2">
        <span className="text-lg font-bold text-green-500">--</span>
      </div>
    )
  }

  return (
    <div className={`rounded-lg border p-4 bg-green-500/10`}>
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <Activity className="h-5 w-5" />
          <span className="font-semibold">Health Score</span>
        </div>
      </div>

      <div className="text-4xl font-bold mb-2">
        <span className="text-green-500">--</span>
        <span className="text-lg text-muted-foreground">/100</span>
      </div>

      <p className="text-sm text-muted-foreground">No data available</p>
    </div>
  )
}