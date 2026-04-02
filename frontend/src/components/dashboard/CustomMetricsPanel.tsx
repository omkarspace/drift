"use client"

import { useState, useEffect, useCallback } from "react"
import { 
  Plus, Trash2, AlertTriangle, CheckCircle2, Activity, Loader2, RefreshCw, Settings
} from "lucide-react"
import { cn } from "@/lib/utils"
import { api, CustomMetricResponse, CustomMetricEvaluation } from "@/lib/api"

interface CustomMetricsPanelProps {
  className?: string
}

export function CustomMetricsPanel({ className }: CustomMetricsPanelProps) {
  const [metrics, setMetrics] = useState<CustomMetricResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showCreate, setShowCreate] = useState(false)
  const [creating, setCreating] = useState(false)
  const [newMetric, setNewMetric] = useState({ name: "", query: "", threshold: 0.25, direction: "above", description: "" })

  const fetchMetrics = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await api.getCustomMetrics()
      setMetrics(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load custom metrics")
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { fetchMetrics() }, [fetchMetrics])

  const handleCreate = async () => {
    if (!newMetric.name.trim() || !newMetric.query.trim()) return
    setCreating(true)
    try {
      await api.createCustomMetric({
        name: newMetric.name,
        query: newMetric.query,
        threshold: newMetric.threshold,
        direction: newMetric.direction,
        description: newMetric.description || undefined,
      })
      setShowCreate(false)
      setNewMetric({ name: "", query: "", threshold: 0.25, direction: "above", description: "" })
      await fetchMetrics()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create metric")
    } finally {
      setCreating(false)
    }
  }

  const handleDelete = async (name: string) => {
    try {
      await api.deleteCustomMetric(name)
      setMetrics(prev => prev.filter(m => m.name !== name))
    } catch (err) {
      console.error("Failed to delete metric:", err)
    }
  }

  const handleRefresh = () => fetchMetrics()

  return (
    <div className={cn("space-y-4", className)}>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Settings className="h-5 w-5 text-primary" />
          <h2 className="text-lg font-semibold">Custom Metrics</h2>
          <span className="text-xs text-muted-foreground px-2 py-0.5 bg-muted rounded-full">{metrics.length}</span>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={handleRefresh} className="p-2 hover:bg-muted rounded-lg transition-colors" title="Refresh">
            <RefreshCw className={cn("h-4 w-4 text-muted-foreground", loading && "animate-spin")} />
          </button>
          <button
            onClick={() => setShowCreate(!showCreate)}
            className="flex items-center gap-1.5 px-3 py-2 text-sm bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors"
          >
            <Plus className="h-4 w-4" />
            Add Metric
          </button>
        </div>
      </div>

      {/* Create Form */}
      {showCreate && (
        <div className="p-4 border rounded-lg bg-card space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-muted-foreground">Metric Name</label>
              <input
                type="text"
                value={newMetric.name}
                onChange={e => setNewMetric(p => ({ ...p, name: e.target.value }))}
                placeholder="e.g., high_drift_alert"
                className="w-full mt-1 px-3 py-2 text-sm bg-muted border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>
            <div>
              <label className="text-xs text-muted-foreground">Query</label>
              <input
                type="text"
                value={newMetric.query}
                onChange={e => setNewMetric(p => ({ ...p, query: e.target.value }))}
                placeholder="e.g., avg(model_feature_drift)"
                className="w-full mt-1 px-3 py-2 text-sm bg-muted border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="text-xs text-muted-foreground">Threshold</label>
              <input
                type="number"
                step="0.01"
                value={newMetric.threshold}
                onChange={e => setNewMetric(p => ({ ...p, threshold: parseFloat(e.target.value) || 0 }))}
                className="w-full mt-1 px-3 py-2 text-sm bg-muted border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>
            <div>
              <label className="text-xs text-muted-foreground">Direction</label>
              <select
                value={newMetric.direction}
                onChange={e => setNewMetric(p => ({ ...p, direction: e.target.value }))}
                className="w-full mt-1 px-3 py-2 text-sm bg-muted border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
              >
                <option value="above">Above (alert when &gt; threshold)</option>
                <option value="below">Below (alert when &lt; threshold)</option>
              </select>
            </div>
            <div>
              <label className="text-xs text-muted-foreground">Description</label>
              <input
                type="text"
                value={newMetric.description}
                onChange={e => setNewMetric(p => ({ ...p, description: e.target.value }))}
                placeholder="Optional"
                className="w-full mt-1 px-3 py-2 text-sm bg-muted border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handleCreate}
              disabled={creating || !newMetric.name || !newMetric.query}
              className="px-4 py-2 text-sm bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 disabled:opacity-50 transition-colors flex items-center gap-2"
            >
              {creating && <Loader2 className="h-4 w-4 animate-spin" />}
              {creating ? "Creating..." : "Create Metric"}
            </button>
            <button onClick={() => setShowCreate(false)} className="px-4 py-2 text-sm text-muted-foreground hover:text-foreground transition-colors">
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Error */}
      {error && (
        <div className="p-3 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 rounded-lg text-sm text-red-600 dark:text-red-400">
          {error}
        </div>
      )}

      {/* Loading */}
      {loading && metrics.length === 0 && (
        <div className="flex items-center justify-center py-12 text-muted-foreground">
          <Loader2 className="h-6 w-6 animate-spin mr-2" /> Loading metrics...
        </div>
      )}

      {/* Metrics List */}
      {!loading && metrics.length === 0 && !error && (
        <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
          <Settings className="h-10 w-10 mb-2 opacity-50" />
          <p>No custom metrics defined</p>
          <p className="text-xs">Create one to monitor specific thresholds</p>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {metrics.map(metric => (
          <div key={metric.name} className="p-4 border rounded-lg bg-card hover:shadow-sm transition-shadow">
            <div className="flex items-start justify-between mb-2">
              <div>
                <h3 className="font-medium text-sm">{metric.name}</h3>
                {metric.description && <p className="text-xs text-muted-foreground mt-0.5">{metric.description}</p>}
              </div>
              <button onClick={() => handleDelete(metric.name)} className="p-1.5 hover:bg-muted rounded transition-colors text-muted-foreground hover:text-red-500">
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-muted-foreground font-mono bg-muted px-1.5 py-0.5 rounded">{metric.query}</span>
                <span className="text-muted-foreground">{metric.direction === "above" ? ">" : "<"} {metric.threshold}</span>
              </div>
              {metric.value !== null && (
                <div className="flex items-center justify-between">
                  <span className="text-2xl font-bold">{metric.value.toFixed(4)}</span>
                  <div className={cn(
                    "flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium",
                    metric.triggered ? "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300" : "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300"
                  )}>
                    {metric.triggered ? <AlertTriangle className="h-3 w-3" /> : <CheckCircle2 className="h-3 w-3" />}
                    {metric.triggered ? "Triggered" : "OK"}
                  </div>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
