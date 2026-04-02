"use client"

import { useState, useEffect, useCallback } from "react"
import { BarChart3, AlertTriangle, Loader2, RefreshCw } from "lucide-react"
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts"
import { cn } from "@/lib/utils"
import { api, PredictionDistributionResponse } from "@/lib/api"

interface PredictionDistributionProps {
  className?: string
}

const CLASS_LABELS: Record<string, string> = { "0": "setosa", "1": "versicolor", "2": "virginica" }

export function PredictionDistribution({ className }: PredictionDistributionProps) {
  const [data, setData] = useState<PredictionDistributionResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchDistribution = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const result = await api.getPredictionDistribution()
      setData(result)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load distribution")
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { fetchDistribution() }, [fetchDistribution])

  if (loading) {
    return (
      <div className={cn("flex items-center justify-center py-12 text-muted-foreground", className)}>
        <Loader2 className="h-6 w-6 animate-spin mr-2" /> Loading distribution...
      </div>
    )
  }

  if (error || !data) {
    return (
      <div className={cn("p-4 border rounded-lg bg-card", className)}>
        <div className="flex items-center gap-2 mb-2">
          <BarChart3 className="h-5 w-5 text-primary" />
          <h2 className="text-lg font-semibold">Prediction Distribution</h2>
        </div>
        <p className="text-sm text-red-500">{error || "No data available"}</p>
        <button onClick={fetchDistribution} className="mt-2 text-sm text-primary hover:underline">Retry</button>
      </div>
    )
  }

  const chartData = data.classes.map(cls => ({
    name: CLASS_LABELS[cls] || `Class ${cls}`,
    Reference: data.reference_distribution[cls] || 0,
    Current: data.current_distribution[cls] || 0,
  }))

  return (
    <div className={cn("space-y-4", className)}>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <BarChart3 className="h-5 w-5 text-primary" />
          <h2 className="text-lg font-semibold">Prediction Distribution</h2>
        </div>
        <button onClick={fetchDistribution} className="p-2 hover:bg-muted rounded-lg transition-colors" title="Refresh">
          <RefreshCw className={cn("h-4 w-4 text-muted-foreground", loading && "animate-spin")} />
        </button>
      </div>

      {data.imbalance_warning && (
        <div className="p-3 bg-yellow-50 dark:bg-yellow-950/50 border border-yellow-200 dark:border-yellow-800 rounded-lg flex items-center gap-2 text-sm text-yellow-700 dark:text-yellow-300">
          <AlertTriangle className="h-4 w-4" />
          Class imbalance detected: ratio {data.class_imbalance_ratio.toFixed(1)}x
        </div>
      )}

      {/* Chart */}
      <div className="p-4 border rounded-lg bg-card">
        <ResponsiveContainer width="100%" height={250}>
          <BarChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
            <XAxis dataKey="name" tick={{ fontSize: 12 }} stroke="hsl(var(--muted-foreground))" />
            <YAxis tick={{ fontSize: 12 }} stroke="hsl(var(--muted-foreground))" />
            <Tooltip
              contentStyle={{
                backgroundColor: "hsl(var(--card))",
                border: "1px solid hsl(var(--border))",
                borderRadius: 8,
                fontSize: 12,
              }}
            />
            <Legend />
            <Bar dataKey="Reference" fill="hsl(var(--muted-foreground) / 0.4)" radius={[4, 4, 0, 0]} />
            <Bar dataKey="Current" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Metrics */}
      <div className="grid grid-cols-3 gap-3">
        <div className="p-3 border rounded-lg bg-card">
          <div className="text-xs text-muted-foreground mb-1">KL Divergence</div>
          <div className={cn("text-xl font-bold", data.kl_divergence > 0.1 ? "text-red-500" : data.kl_divergence > 0.05 ? "text-yellow-500" : "text-green-500")}>
            {data.kl_divergence.toFixed(4)}
          </div>
          <div className="text-xs text-muted-foreground mt-1">{data.kl_divergence > 0.1 ? "Significant drift" : data.kl_divergence > 0.05 ? "Moderate drift" : "Low drift"}</div>
        </div>
        <div className="p-3 border rounded-lg bg-card">
          <div className="text-xs text-muted-foreground mb-1">Entropy</div>
          <div className="text-xl font-bold">{data.entropy.toFixed(4)}</div>
          <div className="text-xs text-muted-foreground mt-1">Prediction diversity</div>
        </div>
        <div className="p-3 border rounded-lg bg-card">
          <div className="text-xs text-muted-foreground mb-1">Imbalance Ratio</div>
          <div className={cn("text-xl font-bold", data.class_imbalance_ratio > 5 ? "text-red-500" : data.class_imbalance_ratio > 3 ? "text-yellow-500" : "text-green-500")}>
            {data.class_imbalance_ratio.toFixed(1)}x
          </div>
          <div className="text-xs text-muted-foreground mt-1">Max/min class ratio</div>
        </div>
      </div>
    </div>
  )
}
