"use client"

import { useState, useEffect, useCallback } from "react"
import { 
  FlaskConical, Plus, Play, Pause, CheckCircle2, Loader2, RefreshCw, Trophy, BarChart3
} from "lucide-react"
import { cn } from "@/lib/utils"
import { api, ABExperimentResponse, ABResultsResponse } from "@/lib/api"

interface ABTestDashboardProps {
  className?: string
}

export function ABTestDashboard({ className }: ABTestDashboardProps) {
  const [experiments, setExperiments] = useState<ABExperimentResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showCreate, setShowCreate] = useState(false)
  const [creating, setCreating] = useState(false)
  const [selectedExp, setSelectedExp] = useState<number | null>(null)
  const [results, setResults] = useState<ABResultsResponse | null>(null)
  const [newExp, setNewExp] = useState({ name: "", model_a: "current", model_b: "candidate", traffic_split: 0.5 })

  const fetchExperiments = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await api.getABExperiments()
      setExperiments(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load experiments")
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { fetchExperiments() }, [fetchExperiments])

  const fetchResults = async (expId: number) => {
    setSelectedExp(expId)
    try {
      const data = await api.getABResults(expId)
      setResults(data)
    } catch (err) {
      console.error("Failed to load results:", err)
    }
  }

  const handleCreate = async () => {
    if (!newExp.name.trim()) return
    setCreating(true)
    try {
      await api.createABExperiment(newExp)
      setShowCreate(false)
      setNewExp({ name: "", model_a: "current", model_b: "candidate", traffic_split: 0.5 })
      await fetchExperiments()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create experiment")
    } finally {
      setCreating(false)
    }
  }

  const handleStatusChange = async (expId: number, status: string) => {
    try {
      await api.updateABStatus(expId, status)
      await fetchExperiments()
    } catch (err) {
      console.error("Failed to update status:", err)
    }
  }

  return (
    <div className={cn("space-y-4", className)}>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <FlaskConical className="h-5 w-5 text-primary" />
          <h2 className="text-lg font-semibold">A/B Testing</h2>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={fetchExperiments} className="p-2 hover:bg-muted rounded-lg transition-colors" title="Refresh">
            <RefreshCw className={cn("h-4 w-4 text-muted-foreground", loading && "animate-spin")} />
          </button>
          <button
            onClick={() => setShowCreate(!showCreate)}
            className="flex items-center gap-1.5 px-3 py-2 text-sm bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors"
          >
            <Plus className="h-4 w-4" />
            New Experiment
          </button>
        </div>
      </div>

      {/* Create Form */}
      {showCreate && (
        <div className="p-4 border rounded-lg bg-card space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-muted-foreground">Experiment Name</label>
              <input type="text" value={newExp.name} onChange={e => setNewExp(p => ({ ...p, name: e.target.value }))} placeholder="e.g., v2 vs v3 comparison" className="w-full mt-1 px-3 py-2 text-sm bg-muted border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary" />
            </div>
            <div>
              <label className="text-xs text-muted-foreground">Traffic Split (Model A)</label>
              <input type="number" step="0.1" min="0" max="1" value={newExp.traffic_split} onChange={e => setNewExp(p => ({ ...p, traffic_split: parseFloat(e.target.value) || 0 }))} className="w-full mt-1 px-3 py-2 text-sm bg-muted border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-muted-foreground">Model A (Control)</label>
              <input type="text" value={newExp.model_a} onChange={e => setNewExp(p => ({ ...p, model_a: e.target.value }))} className="w-full mt-1 px-3 py-2 text-sm bg-muted border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary" />
            </div>
            <div>
              <label className="text-xs text-muted-foreground">Model B (Variant)</label>
              <input type="text" value={newExp.model_b} onChange={e => setNewExp(p => ({ ...p, model_b: e.target.value }))} className="w-full mt-1 px-3 py-2 text-sm bg-muted border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary" />
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={handleCreate} disabled={creating || !newExp.name} className="px-4 py-2 text-sm bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 disabled:opacity-50 transition-colors flex items-center gap-2">
              {creating && <Loader2 className="h-4 w-4 animate-spin" />}
              {creating ? "Creating..." : "Create Experiment"}
            </button>
            <button onClick={() => setShowCreate(false)} className="px-4 py-2 text-sm text-muted-foreground hover:text-foreground transition-colors">Cancel</button>
          </div>
        </div>
      )}

      {error && <div className="p-3 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 rounded-lg text-sm text-red-600 dark:text-red-400">{error}</div>}

      {loading && experiments.length === 0 && (
        <div className="flex items-center justify-center py-12 text-muted-foreground"><Loader2 className="h-6 w-6 animate-spin mr-2" /> Loading experiments...</div>
      )}

      {!loading && experiments.length === 0 && !error && (
        <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
          <FlaskConical className="h-10 w-10 mb-2 opacity-50" />
          <p>No A/B experiments yet</p>
          <p className="text-xs">Create one to compare model versions</p>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Experiment List */}
        <div className="space-y-3">
          {experiments.map(exp => (
            <button
              key={exp.id}
              onClick={() => fetchResults(exp.id)}
              className={cn(
                "w-full text-left p-4 border rounded-lg bg-card hover:shadow-sm transition-all",
                selectedExp === exp.id && "ring-2 ring-primary"
              )}
            >
              <div className="flex items-center justify-between mb-2">
                <h3 className="font-medium text-sm">{exp.name}</h3>
                <span className={cn(
                  "px-2 py-0.5 text-xs font-medium rounded-full",
                  exp.status === "active" ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300" :
                  exp.status === "completed" ? "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300" :
                  "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300"
                )}>
                  {exp.status}
                </span>
              </div>
              <div className="flex items-center gap-4 text-xs text-muted-foreground">
                <span>{exp.model_a} <span className="text-primary font-medium">vs</span> {exp.model_b}</span>
                <span>Split: {(exp.traffic_split * 100).toFixed(0)}%</span>
              </div>
              <div className="flex items-center gap-4 mt-2 text-xs">
                <span className="text-muted-foreground">A: {exp.total_predictions_a} preds</span>
                <span className="text-muted-foreground">B: {exp.total_predictions_b} preds</span>
                {exp.winner && <span className="flex items-center gap-1 text-green-600"><Trophy className="h-3 w-3" /> {exp.winner}</span>}
              </div>
              <div className="flex items-center gap-2 mt-2">
                {exp.status === "active" && (
                  <button onClick={(e) => { e.stopPropagation(); handleStatusChange(exp.id, "paused") }} className="text-xs text-muted-foreground hover:text-foreground flex items-center gap-1">
                    <Pause className="h-3 w-3" /> Pause
                  </button>
                )}
                {exp.status === "paused" && (
                  <button onClick={(e) => { e.stopPropagation(); handleStatusChange(exp.id, "active") }} className="text-xs text-muted-foreground hover:text-foreground flex items-center gap-1">
                    <Play className="h-3 w-3" /> Resume
                  </button>
                )}
                {exp.status !== "completed" && (
                  <button onClick={(e) => { e.stopPropagation(); handleStatusChange(exp.id, "completed") }} className="text-xs text-muted-foreground hover:text-foreground flex items-center gap-1">
                    <CheckCircle2 className="h-3 w-3" /> Complete
                  </button>
                )}
              </div>
            </button>
          ))}
        </div>

        {/* Results Panel */}
        {results && (
          <div className="p-4 border rounded-lg bg-card">
            <h3 className="font-medium mb-4 flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-primary" />
              Results: {results.experiment.name}
            </h3>
            
            <div className="grid grid-cols-2 gap-4 mb-4">
              {/* Model A */}
              <div className={cn("p-3 rounded-lg border", results.winner === results.experiment.model_a ? "border-green-300 bg-green-50 dark:bg-green-950/30 dark:border-green-800" : "bg-muted/50")}>
                <div className="flex items-center justify-between mb-2">
                  <span className="font-medium text-sm">{results.experiment.model_a}</span>
                  {results.winner === results.experiment.model_a && <Trophy className="h-4 w-4 text-green-500" />}
                </div>
                <div className="text-2xl font-bold mb-1">{results.model_a.accuracy !== null ? `${(results.model_a.accuracy * 100).toFixed(1)}%` : "N/A"}</div>
                <div className="text-xs text-muted-foreground">{results.model_a.total_predictions} predictions, {results.model_a.with_feedback} with feedback</div>
              </div>

              {/* Model B */}
              <div className={cn("p-3 rounded-lg border", results.winner === results.experiment.model_b ? "border-green-300 bg-green-50 dark:bg-green-950/30 dark:border-green-800" : "bg-muted/50")}>
                <div className="flex items-center justify-between mb-2">
                  <span className="font-medium text-sm">{results.experiment.model_b}</span>
                  {results.winner === results.experiment.model_b && <Trophy className="h-4 w-4 text-green-500" />}
                </div>
                <div className="text-2xl font-bold mb-1">{results.model_b.accuracy !== null ? `${(results.model_b.accuracy * 100).toFixed(1)}%` : "N/A"}</div>
                <div className="text-xs text-muted-foreground">{results.model_b.total_predictions} predictions, {results.model_b.with_feedback} with feedback</div>
              </div>
            </div>

            {results.winner && (
              <div className="p-3 bg-green-50 dark:bg-green-950/30 rounded-lg text-sm">
                <span className="font-medium text-green-700 dark:text-green-300">Winner: {results.winner}</span>
                {results.significance?.confidence && (
                  <span className="text-muted-foreground ml-2">({(results.significance.confidence * 100).toFixed(1)}% confidence)</span>
                )}
              </div>
            )}

            {!results.winner && results.model_a.total_predictions < 10 && (
              <div className="p-3 bg-yellow-50 dark:bg-yellow-950/30 rounded-lg text-sm text-yellow-700 dark:text-yellow-300">
                Need more predictions with feedback to determine a winner
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
