"use client"

import { useEffect, useState } from "react"
import { Activity, TrendingUp, TrendingDown, Minus, AlertTriangle } from "lucide-react"
import { api, type HealthScoreResponse } from "@/lib/api"

interface ModelHealthScoreProps {
  modelId?: string
  compact?: boolean
}

export function ModelHealthScore({ modelId = "iris-classifier", compact = false }: ModelHealthScoreProps) {
  const [health, setHealth] = useState<HealthScoreResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    async function fetchHealth() {
      try {
        const data = await api.getModelHealthScore(modelId)
        setHealth(data)
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load health score")
      } finally {
        setLoading(false)
      }
    }

    fetchHealth()
    const interval = setInterval(fetchHealth, 60000)
    return () => clearInterval(interval)
  }, [modelId])

  if (loading) {
    return (
      <div className="flex items-center gap-2">
        <div className="w-8 h-8 rounded-full border-2 border-primary/30 border-t-primary animate-spin" />
        <span className="text-sm text-muted-foreground">Loading...</span>
      </div>
    )
  }

  if (error || !health) {
    return (
      <div className="flex items-center gap-2 text-muted-foreground">
        <AlertTriangle className="h-4 w-4" />
        <span className="text-sm">Health unavailable</span>
      </div>
    )
  }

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

  const getTrendIcon = (trend: string) => {
    switch (trend) {
      case "improving":
        return <TrendingUp className="h-4 w-4 text-green-500" />
      case "degrading":
        return <TrendingDown className="h-4 w-4 text-red-500" />
      default:
        return <Minus className="h-4 w-4 text-muted-foreground" />
    }
  }

  if (compact) {
    return (
      <div className="flex items-center gap-2">
        <span className={`text-lg font-bold ${getScoreColor(health.score)}`}>
          {health.score}
        </span>
        {getTrendIcon(health.trend)}
      </div>
    )
  }

  return (
    <div className={`rounded-lg border p-4 ${getScoreBgColor(health.score)}`}>
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <Activity className="h-5 w-5" />
          <span className="font-semibold">Health Score</span>
        </div>
        {getTrendIcon(health.trend)}
      </div>

      <div className="text-4xl font-bold mb-2">
        <span className={getScoreColor(health.score)}>{health.score}</span>
        <span className="text-lg text-muted-foreground">/100</span>
      </div>

      <p className="text-sm text-muted-foreground">{health.status}</p>

      {health.breakdown && (
        <div className="mt-3 pt-3 border-t text-xs space-y-1">
          <div className="flex justify-between">
            <span>Drift deduction:</span>
            <span>-{health.breakdown.drift_deduction}</span>
          </div>
          <div className="flex justify-between">
            <span>Accuracy deduction:</span>
            <span>-{health.breakdown.accuracy_deduction}</span>
          </div>
          <div className="flex justify-between">
            <span>Alert deduction:</span>
            <span>-{health.breakdown.alert_deduction}</span>
          </div>
        </div>
      )}
    </div>
  )
}