"use client"

import { useState, useCallback, useEffect } from "react"
import { useRouter } from "next/navigation"
import { FlaskConical, Upload, AlertTriangle, CheckCircle2, Loader2 } from "lucide-react"
import { api } from "@/lib/api"
import type { SandboxAnalyzeResponse, SandboxModel } from "@/types/api"
import { cn } from "@/lib/utils"

export default function SandboxPage() {
  const router = useRouter()
  const [file, setFile] = useState<File | null>(null)
  const [modelId, setModelId] = useState("")
  const [models, setModels] = useState<SandboxModel[]>([])
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<SandboxAnalyzeResponse | null>(null)
  const [error, setError] = useState("")
  const [threshold, setThreshold] = useState(0.1)
  const [modelsLoading, setModelsLoading] = useState(true)

  useEffect(() => {
    const controller = new AbortController();
    api.listSandboxModels().then(res => {
      setModels(res.models)
      if (res.models.length > 0) setModelId(res.models[0].id)
    }).catch(() => {}).finally(() => setModelsLoading(false))
    return () => controller.abort()
  }, [])

  const handleFileChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setFile(e.target.files?.[0] ?? null)
    setResult(null)
    setError("")
  }, [])

  const handleAnalyze = useCallback(async () => {
    if (!file || !modelId) return
    setLoading(true)
    setError("")
    setResult(null)
    try {
      const res = await api.analyzeSandbox(file, modelId)
      setResult(res)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Analysis failed")
    } finally {
      setLoading(false)
    }
  }, [file, modelId])

  const getThresholdResult = () => {
    if (!result) return null
    const driftingFeatures = Object.entries(result.feature_analysis).filter(
      ([_, f]) => f.expected_drift >= threshold
    )
    const willTrigger = driftingFeatures.length > 0
    let sev = "none"
    if (driftingFeatures.length >= 3) sev = "critical"
    else if (driftingFeatures.length >= 1) sev = "warning"
    return { willTrigger, severity: sev, driftingCount: driftingFeatures.length }
  }

  const thresholdResult = getThresholdResult()

  const severityBadge = (sev: string) => {
    switch (sev) {
      case "critical": return "bg-rose-500/20 text-rose-400 border-rose-500/30"
      case "warning": return "bg-amber-400/20 text-amber-400 border-amber-400/30"
      default: return "bg-emerald-400/20 text-emerald-400 border-emerald-400/30"
    }
  }

  const psiStyle = (psi: number) => {
    if (psi >= threshold) return { bar: "bg-rose-500", bg: "bg-rose-500/10", text: "text-rose-400 border-rose-500/30", label: "Drifting" }
    if (psi >= threshold * 0.7) return { bar: "bg-amber-400", bg: "bg-amber-400/10", text: "text-amber-400 border-amber-400/30", label: "Moderate" }
    return { bar: "bg-emerald-400", bg: "bg-emerald-400/10", text: "text-emerald-400 border-emerald-400/30", label: "Stable" }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 to-emerald-600 shadow-lg shadow-emerald-500/20">
          <FlaskConical className="h-5 w-5 text-white" />
        </div>
        <h1 className="text-2xl font-bold text-white">What-If Sandbox</h1>
      </div>

      {/* Upload area */}
      <div className="glass rounded-xl p-8 border-2 border-dashed border-white/10 hover:border-emerald-400/50 transition-colors">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-emerald-400/10 border border-emerald-400/20 flex items-center justify-center shrink-0">
              <Upload className="w-6 h-6 text-emerald-400" />
            </div>
            <div>
              <p className="font-semibold text-sm text-white">Upload proposed dataset (CSV)</p>
              <p className="text-xs text-zinc-500">Compare against your model&rsquo;s baseline to predict drift</p>
            </div>
          </div>
          <div className="flex items-center gap-3 w-full sm:w-auto">
            <select
              value={modelId}
              onChange={e => setModelId(e.target.value)}
              className="bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-xs text-zinc-400 flex-1 sm:flex-initial"
              disabled={modelsLoading}
            >
              {modelsLoading ? (
                <option>Loading models...</option>
              ) : models.length === 0 ? (
                <option>No models available</option>
              ) : models.map(m => (
                <option key={m.id} value={m.id}>{m.name}</option>
              ))}
            </select>
            <input
              type="file"
              accept=".csv"
              onChange={handleFileChange}
              className="text-xs text-zinc-500 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border file:border-white/10 file:bg-white/5 file:text-xs file:font-medium file:text-zinc-400 hover:file:bg-white/10 flex-1 sm:flex-initial"
            />
            <button
              onClick={handleAnalyze}
              disabled={!file || !modelId || loading}
              className="px-4 py-2 bg-emerald-400 text-zinc-950 rounded-xl font-medium hover:bg-emerald-300 disabled:opacity-50 transition-colors shrink-0"
            >
              {loading ? (
                <><Loader2 className="w-4 h-4 mr-2 animate-spin inline" /> Analyzing</>
              ) : (
                "Analyze"
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="glass rounded-xl p-4 border-l-4 border-l-rose-500">
          <div className="flex items-center gap-3">
            <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0" />
            <p className="text-sm text-rose-300 flex-1">{error}</p>
            <button
              onClick={handleAnalyze}
              className="px-4 py-2 glass rounded-xl text-zinc-400 hover:text-white text-sm transition-colors"
            >
              Retry
            </button>
          </div>
        </div>
      )}

      {/* Loading */}
      {loading && !result && (
        <div className="space-y-4">
          <div className="grid grid-cols-4 gap-4">
            {[1,2,3,4].map(i => (
              <div key={i} className="animate-pulse bg-white/5 rounded-xl h-24" />
            ))}
          </div>
          <div className="animate-pulse bg-white/5 rounded-xl h-64" />
        </div>
      )}

      {/* Results */}
      {result && (
        <>
          {/* Summary Cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="glass rounded-xl p-5 text-center">
              <p className="text-xs text-zinc-500 mb-2">Drift Prediction</p>
              <span className={cn(
                "inline-block px-3 py-1 rounded-full text-sm font-medium border",
                thresholdResult?.willTrigger
                  ? "bg-rose-500/20 text-rose-400 border-rose-500/30"
                  : "bg-emerald-400/20 text-emerald-400 border-emerald-400/30"
              )}>
                {thresholdResult?.willTrigger ? "Drift Expected" : "No Drift"}
              </span>
            </div>
            <div className="glass rounded-xl p-5 text-center">
              <p className="text-xs text-zinc-500 mb-2">Time to Drift</p>
              <p className="text-lg font-bold text-amber-400">{result.time_to_drift}</p>
            </div>
            <div className="glass rounded-xl p-5 text-center">
              <p className="text-xs text-zinc-500 mb-2">Confidence</p>
              <p className="text-lg font-bold text-emerald-400">{(result.confidence * 100).toFixed(1)}%</p>
            </div>
            <div className="glass rounded-xl p-5 text-center">
              <p className="text-xs text-zinc-500 mb-2">Severity</p>
              <span className={cn(
                "inline-block px-3 py-1 rounded-full text-sm font-medium border",
                severityBadge(thresholdResult?.severity ?? result.severity)
              )}>
                {thresholdResult?.severity ?? result.severity}
              </span>
            </div>
          </div>

          {/* Threshold Slider */}
          <div className="glass rounded-xl p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-semibold text-white">Drift Threshold (PSI)</h2>
              <span className="text-sm font-mono font-bold text-emerald-400">{threshold.toFixed(2)}</span>
            </div>
            <input
              type="range"
              min="0"
              max="1"
              step="0.01"
              value={threshold}
              onChange={e => setThreshold(parseFloat(e.target.value))}
              className="w-full accent-emerald-400"
            />
            <div className="flex justify-between text-xs text-zinc-500 mt-1">
              <span>Strict (0.00)</span>
              <span>Lenient (1.00)</span>
            </div>
            {thresholdResult && (
              <p className="text-xs text-zinc-500 mt-3">
                At threshold {threshold.toFixed(2)}: <strong className="text-white">{thresholdResult.driftingCount}</strong> of {Object.keys(result.feature_analysis).length} features drifting
              </p>
            )}
          </div>

          {/* Feature Analysis */}
          <div className="glass rounded-xl p-6">
            <h2 className="text-sm font-semibold text-white mb-4">Feature Analysis</h2>
            <div className="space-y-3">
              {Object.entries(result.feature_analysis).map(([name, metric]) => {
                const s = psiStyle(metric.expected_drift)
                return (
                  <div key={name} className={cn("flex items-center gap-4 p-3 rounded-lg", s.bg)}>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between mb-1">
                        <p className="text-sm font-medium text-white truncate">{name}</p>
                        <span className="text-xs font-mono text-zinc-500 ml-2">{metric.expected_drift.toFixed(4)}</span>
                      </div>
                      <div className="relative h-2 rounded-full bg-white/5">
                        <div
                          className={cn("h-2 rounded-full transition-all", s.bar)}
                          style={{ width: `${Math.min(metric.expected_drift / threshold * 100, 100)}%` }}
                        />
                      </div>
                      <div className="flex items-center gap-2 mt-1.5">
                        <svg width="60" height="16" className="shrink-0">
                          <line x1="0" y1="12" x2="60" y2="12" stroke="currentColor" className="text-zinc-600" strokeWidth="1" />
                          <circle cx={Math.round(metric.baseline_mean * 10) % 60} cy="8" r="3" fill="currentColor" className="text-emerald-400" />
                          <circle cx={Math.round(metric.proposed_mean * 10) % 60} cy="8" r="3" fill="currentColor" className="text-amber-400" />
                        </svg>
                        <span className="text-[10px] text-zinc-500">
                          baseline <span className="text-emerald-400">{metric.baseline_mean.toFixed(2)}</span>
                          {" → "}
                          proposed <span className="text-amber-400">{metric.proposed_mean.toFixed(2)}</span>
                        </span>
                      </div>
                    </div>
                    <span className={cn("px-2 py-0.5 rounded-full text-xs font-medium border shrink-0", s.text)}>
                      {s.label}
                    </span>
                  </div>
                )
              })}
            </div>
          </div>

          {/* Recommendation */}
          <div className={cn("glass rounded-xl p-5 border-l-4", thresholdResult?.willTrigger ? "border-l-amber-400" : "border-l-emerald-400")}>
            <div className="flex items-start gap-3">
              {thresholdResult?.willTrigger ? (
                <AlertTriangle className="w-5 h-5 text-amber-400 mt-0.5 shrink-0" />
              ) : (
                <CheckCircle2 className="w-5 h-5 text-emerald-400 mt-0.5 shrink-0" />
              )}
              <div className="flex-1">
                <p className={cn("text-sm font-semibold", thresholdResult?.willTrigger ? "text-amber-300" : "text-emerald-300")}>
                  {thresholdResult?.willTrigger ? "Action Recommended" : "All Clear"}
                </p>
                <p className="text-sm text-zinc-400 mt-1">{result.recommendation}</p>
                {result.llm_analysis && (
                  <p className="text-xs text-zinc-500 mt-2 italic">{result.llm_analysis}</p>
                )}
              </div>
              <button
                onClick={() => router.push('/alerts/rules')}
                className="px-4 py-2 glass rounded-xl text-zinc-400 hover:text-white text-sm transition-colors shrink-0"
              >
                Create Alert Rule
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
