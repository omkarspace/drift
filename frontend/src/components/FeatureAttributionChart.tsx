"use client"

import { useState, useEffect, useCallback } from "react"
import { 
  TrendingUp, AlertTriangle, Loader2, RefreshCw, ShieldAlert, BarChart3
} from "lucide-react"
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine, Cell } from "recharts"
import { cn } from "@/lib/utils"
import { api, FeatureAttributionResponse } from "@/lib/api"

interface FeatureAttributionChartProps {
  className?: string
  driftThreshold?: number
}

export function FeatureAttributionChart({ className, driftThreshold = 0.3 }: FeatureAttributionChartProps) {
  const [data, setData] = useState<FeatureAttributionResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchAttribution = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const result = await api.getFeatureAttribution()
      setData(result)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load feature attribution")
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { fetchAttribution() }, [fetchAttribution])

  if (loading) {
    return (
      <div className={cn("flex items-center justify-center py-12 text-muted-foreground", className)}>
        <Loader2 className="h-6 w-6 animate-spin mr-2" /> Loading feature attribution...
      </div>
    )
  }

  if (error || !data) {
    return (
      <div className={cn("p-4 border rounded-lg bg-card", className)}>
        <div className="flex items-center gap-2 mb-2">
          <TrendingUp className="h-5 w-5 text-primary" />
          <h2 className="text-lg font-semibold">Feature Attribution Drift</h2>
        </div>
        <p className="text-sm text-red-500">{error || "No data available"}</p>
        <button onClick={fetchAttribution} className="mt-2 text-sm text-primary hover:underline">Retry</button>
      </div>
    )
  }

  const chartData = Object.entries(data.feature_drift)
    .map(([feature, drift]) => ({
      name: feature.replace(/_/g, " "),
      drift: Number(drift),
      stability: data.stability[feature],
    }))
    .sort((a, b) => b.drift - a.drift)

  const getBarColor = (drift: number) => {
    if (drift > driftThreshold) return "hsl(0, 70%, 55%)"  // red
    if (drift > driftThreshold * 0.5) return "hsl(40, 80%, 55%)"  // yellow
    return "hsl(145, 60%, 45%)"  // green
  }

  return (
    <div className={cn("space-y-4", className)}>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <TrendingUp className="h-5 w-5 text-primary" />
          <h2 className="text-lg font-semibold">Feature Attribution Drift</h2>
        </div>
        <button onClick={fetchAttribution} className="p-2 hover:bg-muted rounded-lg transition-colors" title="Refresh">
          <RefreshCw className={cn("h-4 w-4 text-muted-foreground", loading && "animate-spin")} />
        </button>
      </div>

      {/* Alerts */}
      {data.features_above_threshold.length > 0 && (
        <div className="p-3 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 rounded-lg flex items-center gap-2 text-sm text-red-700 dark:text-red-300">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          {data.features_above_threshold.length} feature(s) above drift threshold: {data.features_above_threshold.join(", ")}
        </div>
      )}

      {data.unstable_features.length > 0 && (
        <div className="p-3 bg-yellow-50 dark:bg-yellow-950/50 border border-yellow-200 dark:border-yellow-800 rounded-lg flex items-center gap-2 text-sm text-yellow-700 dark:text-yellow-300">
          <ShieldAlert className="h-4 w-4 shrink-0" />
          {data.unstable_features.length} unstable feature(s) with high drift variance: {data.unstable_features.join(", ")}
        </div>
      )}

      {/* Chart */}
      <div className="p-4 border rounded-lg bg-card">
        <ResponsiveContainer width="100%" height={Math.max(200, chartData.length * 40 + 60)}>
          <BarChart data={chartData} layout="vertical" margin={{ left: 80, right: 30 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
            <XAxis type="number" tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" domain={[0, 'auto']} />
            <YAxis type="category" dataKey="name" tick={{ fontSize: 12 }} stroke="hsl(var(--muted-foreground))" width={75} />
            <Tooltip
              contentStyle={{
                backgroundColor: "hsl(var(--card))",
                border: "1px solid hsl(var(--border))",
                borderRadius: 8,
                fontSize: 12,
              }}
              formatter={(value: number) => [value.toFixed(4), "Drift Score"]}
            />
            <ReferenceLine x={driftThreshold} stroke="hsl(0, 70%, 55%)" strokeDasharray="5 5" label={{ value: "Threshold", position: "top", fontSize: 10 }} />
            <Bar dataKey="drift" radius={[0, 4, 4, 0]}>
              {chartData.map((entry, index) => (
                <Cell key={index} fill={getBarColor(entry.drift)} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Feature Details Table */}
      <div className="border rounded-lg bg-card overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b bg-muted/50">
              <th className="text-left px-4 py-2 font-medium text-muted-foreground">Feature</th>
              <th className="text-right px-4 py-2 font-medium text-muted-foreground">Drift</th>
              <th className="text-right px-4 py-2 font-medium text-muted-foreground">Variance</th>
              <th className="text-center px-4 py-2 font-medium text-muted-foreground">Status</th>
            </tr>
          </thead>
          <tbody>
            {chartData.map(entry => {
              const stability = entry.stability
              const isAboveThreshold = entry.drift > driftThreshold
              const isUnstable = stability?.unstable
              return (
                <tr key={entry.name} className="border-b last:border-0">
                  <td className="px-4 py-2 font-medium">{entry.name}</td>
                  <td className={cn("px-4 py-2 text-right font-mono", isAboveThreshold ? "text-red-500" : "text-green-500")}>
                    {entry.drift.toFixed(4)}
                  </td>
                  <td className="px-4 py-2 text-right font-mono text-muted-foreground">
                    {stability ? stability.variance.toFixed(4) : "-"}
                  </td>
                  <td className="px-4 py-2 text-center">
                    {isUnstable ? (
                      <span className="px-2 py-0.5 text-xs bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-300 rounded-full">Unstable</span>
                    ) : isAboveThreshold ? (
                      <span className="px-2 py-0.5 text-xs bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300 rounded-full">High Drift</span>
                    ) : (
                      <span className="px-2 py-0.5 text-xs bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300 rounded-full">Stable</span>
                    )}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-3 gap-3">
        <div className="p-3 border rounded-lg bg-card">
          <div className="text-xs text-muted-foreground mb-1">Avg Drift</div>
          <div className={cn("text-xl font-bold", data.avg_drift > driftThreshold ? "text-red-500" : "text-green-500")}>
            {data.avg_drift.toFixed(4)}
          </div>
        </div>
        <div className="p-3 border rounded-lg bg-card">
          <div className="text-xs text-muted-foreground mb-1">Most Drifted</div>
          <div className="text-xl font-bold truncate">{data.most_drifted?.replace(/_/g, " ") || "-"}</div>
        </div>
        <div className="p-3 border rounded-lg bg-card">
          <div className="text-xs text-muted-foreground mb-1">Unstable</div>
          <div className={cn("text-xl font-bold", data.unstable_features.length > 0 ? "text-yellow-500" : "text-green-500")}>
            {data.unstable_features.length}
          </div>
        </div>
      </div>
    </div>
  )
}
