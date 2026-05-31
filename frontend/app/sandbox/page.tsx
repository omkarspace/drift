"use client"

import { useState, useCallback, useEffect } from "react"
import { useRouter } from "next/navigation"
import { FlaskConical, Upload, AlertTriangle, CheckCircle2, Loader2 } from "lucide-react"
import { api } from "@/lib/api"
import type { SandboxAnalyzeResponse, SandboxModel } from "@/types/api"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Slider } from "@/components/ui/slider"
import { Skeleton } from "@/components/ui/skeleton"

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

  // Load models on mount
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

  // Client-side threshold recalculation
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

  const severityColor = (sev: string) => {
    switch (sev) {
      case "critical": return "text-red-500 border-red-500/30 bg-red-500/10"
      case "warning": return "text-amber-500 border-amber-500/30 bg-amber-500/10"
      default: return "text-green-500 border-green-500/30 bg-green-500/10"
    }
  }

  const psiColor = (psi: number) => {
    if (psi >= threshold) return "bg-red-500"
    if (psi >= threshold * 0.7) return "bg-amber-500"
    return "bg-green-500"
  }

  const psiBgColor = (psi: number) => {
    if (psi >= threshold) return "bg-red-500/10"
    if (psi >= threshold * 0.7) return "bg-amber-500/10"
    return "bg-green-500/10"
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6 p-6">
      {/* Header */}
      <div className="flex items-center gap-3 mb-2">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-cyan-400 to-blue-600 shadow-sm">
          <FlaskConical className="h-4 w-4 text-white" />
        </div>
        <h1 className="text-2xl font-bold">What-If Sandbox</h1>
      </div>

      {/* Upload Card */}
      <Card className="p-6 border-dashed border-2 border-cyan-500/30">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center shrink-0">
              <Upload className="w-6 h-6 text-cyan-400" />
            </div>
            <div>
              <p className="font-semibold text-sm">Upload proposed dataset (CSV)</p>
              <p className="text-xs text-muted-foreground">Compare against your model&rsquo;s baseline to predict drift</p>
            </div>
          </div>
          <div className="flex items-center gap-3 w-full sm:w-auto">
            <select
              value={modelId}
              onChange={e => setModelId(e.target.value)}
              className="bg-background border border-border rounded-lg px-3 py-2 text-xs text-muted-foreground flex-1 sm:flex-initial"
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
              className="text-xs text-muted-foreground file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border file:border-border file:bg-muted file:text-xs file:font-medium file:text-foreground hover:file:bg-muted/80 flex-1 sm:flex-initial"
            />
            <Button
              onClick={handleAnalyze}
              disabled={!file || !modelId || loading}
              className="bg-gradient-to-r from-cyan-500 to-blue-600 hover:opacity-90"
            >
              {loading ? (
                <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Analyzing</>
              ) : (
                "Analyze"
              )}
            </Button>
          </div>
        </div>
      </Card>

      {/* Error state */}
      {error && (
        <Card className="p-4 border-l-4 border-l-red-500">
          <div className="flex items-center gap-3">
            <AlertTriangle className="w-5 h-5 text-red-400 shrink-0" />
            <p className="text-sm text-red-300">{error}</p>
            <Button variant="outline" size="sm" onClick={handleAnalyze} className="ml-auto">Retry</Button>
          </div>
        </Card>
      )}

      {/* Loading state */}
      {loading && !result && (
        <div className="space-y-4">
          <div className="grid grid-cols-4 gap-4">
            {[1,2,3,4].map(i => <Skeleton key={i} className="h-24 rounded-xl" />)}
          </div>
          <Skeleton className="h-64 rounded-xl" />
        </div>
      )}

      {/* Results */}
      {result && (
        <>
          {/* Summary Cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Card className="p-4 text-center">
              <p className="text-xs text-muted-foreground mb-1">Drift Prediction</p>
              <Badge variant={thresholdResult?.willTrigger ? "destructive" : "secondary"} className="text-sm px-3 py-1">
                {thresholdResult?.willTrigger ? "Drift Expected" : "No Drift"}
              </Badge>
            </Card>
            <Card className="p-4 text-center">
              <p className="text-xs text-muted-foreground mb-1">Time to Drift</p>
              <p className="text-sm font-bold text-amber-400">{result.time_to_drift}</p>
            </Card>
            <Card className="p-4 text-center">
              <p className="text-xs text-muted-foreground mb-1">Confidence</p>
              <p className="text-sm font-bold text-cyan-400">{(result.confidence * 100).toFixed(1)}%</p>
            </Card>
            <Card className="p-4 text-center">
              <p className="text-xs text-muted-foreground mb-1">Severity</p>
              <Badge className={severityColor(thresholdResult?.severity ?? result.severity)}>
                {thresholdResult?.severity ?? result.severity}
              </Badge>
            </Card>
          </div>

          {/* Threshold Slider */}
          <Card className="p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-semibold">Drift Threshold (PSI)</h2>
              <span className="text-sm font-mono font-bold text-cyan-400">{threshold.toFixed(2)}</span>
            </div>
            <Slider
              value={[threshold]}
              onValueChange={([v]) => setThreshold(v)}
              min={0}
              max={1}
              step={0.01}
              className="w-full"
            />
            <div className="flex justify-between text-xs text-muted-foreground mt-1">
              <span>Strict (0.00)</span>
              <span>Lenient (1.00)</span>
            </div>
            {thresholdResult && (
              <p className="text-xs text-muted-foreground mt-3">
                At threshold {threshold.toFixed(2)}: <strong>{thresholdResult.driftingCount}</strong> of {Object.keys(result.feature_analysis).length} features drifting
              </p>
            )}
          </Card>

          {/* Feature Analysis */}
          <Card className="p-6">
            <h2 className="text-sm font-semibold mb-4">Feature Analysis</h2>
            <div className="space-y-3">
              {Object.entries(result.feature_analysis).map(([name, metric]) => (
                <div key={name} className={`flex items-center gap-4 p-3 rounded-lg ${psiBgColor(metric.expected_drift)}`}>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-1">
                      <p className="text-sm font-medium truncate">{name}</p>
                      <span className="text-xs font-mono text-muted-foreground ml-2">{metric.expected_drift.toFixed(4)}</span>
                    </div>
                    <div className="relative h-2 rounded-full bg-muted">
                      <div
                        className={`h-2 rounded-full ${psiColor(metric.expected_drift)}`}
                        style={{ width: `${Math.min(metric.expected_drift / threshold * 100, 100)}%` }}
                      />
                    </div>
                    {/* Inline distribution sparkline */}
                    <div className="flex items-center gap-2 mt-1.5">
                      <svg width="60" height="16" className="shrink-0">
                        <line x1="0" y1="12" x2="60" y2="12" stroke="currentColor" className="text-muted-foreground/30" strokeWidth="1" />
                        <circle cx={Math.round(metric.baseline_mean * 10) % 60} cy="8" r="3" fill="currentColor" className="text-cyan-400" />
                        <circle cx={Math.round(metric.proposed_mean * 10) % 60} cy="8" r="3" fill="currentColor" className="text-amber-400" />
                      </svg>
                      <span className="text-[10px] text-muted-foreground">
                        baseline <span className="text-cyan-400">{metric.baseline_mean.toFixed(2)}</span>
                        {" → "}
                        proposed <span className="text-amber-400">{metric.proposed_mean.toFixed(2)}</span>
                      </span>
                    </div>
                  </div>
                  <Badge variant="outline" className={`text-xs shrink-0 ${
                    metric.expected_drift >= threshold ? "text-red-400 border-red-400/30" :
                    metric.expected_drift >= threshold * 0.7 ? "text-amber-400 border-amber-400/30" :
                    "text-green-400 border-green-400/30"
                  }`}>
                    {metric.expected_drift >= threshold ? "Drifting" :
                     metric.expected_drift >= threshold * 0.7 ? "Moderate" : "Stable"}
                  </Badge>
                </div>
              ))}
            </div>
          </Card>

          {/* Recommendation Banner */}
          <Card className={`p-5 border-l-4 ${
            thresholdResult?.willTrigger ? "border-l-amber-500" : "border-l-green-500"
          }`}>
            <div className="flex items-start gap-3">
              {thresholdResult?.willTrigger ? (
                <AlertTriangle className="w-5 h-5 text-amber-400 mt-0.5 shrink-0" />
              ) : (
                <CheckCircle2 className="w-5 h-5 text-green-400 mt-0.5 shrink-0" />
              )}
              <div className="flex-1">
                <p className="text-sm font-semibold text-amber-300">
                  {thresholdResult?.willTrigger ? "Action Recommended" : "All Clear"}
                </p>
                <p className="text-sm text-muted-foreground mt-1">{result.recommendation}</p>
                {result.llm_analysis && (
                  <p className="text-xs text-muted-foreground/70 mt-2 italic">{result.llm_analysis}</p>
                )}
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => router.push('/alerts/rules')}
                className="shrink-0"
              >
                Create Alert Rule
              </Button>
            </div>
          </Card>
        </>
      )}
    </div>
  )
}
