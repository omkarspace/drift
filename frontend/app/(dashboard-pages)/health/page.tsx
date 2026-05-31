"use client"

import { useState } from "react"
import {
  Activity,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Clock,
  Zap,
  Server,
  Database,
  RefreshCw,
} from "lucide-react"
import { MirrorRing } from "@/components/dashboard/MirrorRing"
import { cn } from "@/lib/utils"

interface ComponentHealth {
  name: string
  status: "healthy" | "degraded" | "unhealthy"
  message: string
}

interface ModelHealth {
  modelId: string
  status: string
  score: number
  uptime: number
  latency: number
  errorRate: number
}

const systemComponents: ComponentHealth[] = [
  { name: "API", status: "healthy", message: "API responding normally" },
  { name: "Database", status: "healthy", message: "PostgreSQL connection healthy" },
  { name: "Cache", status: "healthy", message: "Redis connected" },
  { name: "Background Jobs", status: "healthy", message: "No backlog" },
]

const mockModels: ModelHealth[] = [
  { modelId: "Churn Prediction v2", status: "healthy", score: 0.92, uptime: 99.9, latency: 45, errorRate: 0.01 },
  { modelId: "Fraud Detector", status: "degraded", score: 0.65, uptime: 98.5, latency: 180, errorRate: 0.04 },
  { modelId: "Recommendation Engine", status: "healthy", score: 0.89, uptime: 99.8, latency: 62, errorRate: 0.02 },
]

const statusIcon = (status: string) => {
  switch (status) {
    case "healthy": return <CheckCircle2 className="h-5 w-5 text-emerald-400" />
    case "degraded": return <AlertTriangle className="h-5 w-5 text-amber-400" />
    case "unhealthy": return <XCircle className="h-5 w-5 text-rose-400" />
    default: return <Activity className="h-5 w-5 text-zinc-500" />
  }
}

const statusBorder = (status: string) => {
  switch (status) {
    case "healthy": return "border-l-emerald-400"
    case "degraded": return "border-l-amber-400"
    case "unhealthy": return "border-l-rose-500"
    default: return "border-l-zinc-600"
  }
}

export default function HealthPage() {
  const [refreshing, setRefreshing] = useState(false)
  const [expanded, setExpanded] = useState<string | null>(null)

  const handleRefresh = async () => {
    setRefreshing(true)
    await new Promise((r) => setTimeout(r, 1000))
    setRefreshing(false)
  }

  const healthy = mockModels.filter((m) => m.status === "healthy").length
  const degraded = mockModels.filter((m) => m.status === "degraded").length
  const unhealthy = mockModels.filter((m) => m.status === "unhealthy").length
  const overallScore = mockModels.reduce((a, m) => a + m.score, 0) / mockModels.length

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">System Health</h1>
          <p className="text-sm text-zinc-400 mt-1">Monitor model and infrastructure health</p>
        </div>
        <button
          onClick={handleRefresh}
          disabled={refreshing}
          className="inline-flex items-center gap-2 px-4 py-2 glass rounded-xl text-sm text-zinc-400 hover:text-white transition-colors"
        >
          <RefreshCw className={cn("h-4 w-4", refreshing && "animate-spin")} />
          Refresh
        </button>
      </div>

      {/* Overall Status */}
      <div className="glass rounded-2xl p-6 relative overflow-hidden">
        <div className="gradient-orb w-64 h-64 bg-emerald-400/5 top-[-80px] left-[-80px]" />
        <div className="relative z-10 flex items-center gap-6">
          <div className="relative">
            <MirrorRing score={overallScore} size="lg" />
            <div className="absolute inset-0 flex items-center justify-center">
              <span className="text-3xl font-bold text-white">{(overallScore * 100).toFixed(0)}</span>
            </div>
          </div>
          <div>
            <p className="text-sm text-zinc-500 mb-1">Overall Health</p>
            <p className={cn(
              "text-lg font-semibold",
              overallScore > 0.8 ? "text-emerald-400" :
              overallScore > 0.6 ? "text-amber-400" : "text-rose-400"
            )}>
              {unhealthy > 0 ? "Action required" : degraded > 0 ? "Some models need attention" : "All systems healthy"}
            </p>
            <p className="text-xs text-zinc-500 mt-1">
              {mockModels.length} models &bull; {systemComponents.filter((c) => c.status === "healthy").length}/{systemComponents.length} components healthy
            </p>
          </div>
        </div>
      </div>

      {/* Infrastructure */}
      <div>
        <h3 className="text-sm font-semibold text-zinc-400 uppercase tracking-wider mb-3">Infrastructure</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {systemComponents.map((comp) => (
            <div key={comp.name} className={cn("glass rounded-xl p-4 border-l-4", statusBorder(comp.status))}>
              <div className="flex items-center gap-2 mb-2">
                {comp.name === "API" && <Server className="h-4 w-4 text-zinc-400" />}
                {comp.name === "Database" && <Database className="h-4 w-4 text-zinc-400" />}
                {comp.name === "Cache" && <Zap className="h-4 w-4 text-zinc-400" />}
                {comp.name === "Background Jobs" && <Activity className="h-4 w-4 text-zinc-400" />}
                <span className="text-sm font-medium text-white">{comp.name}</span>
              </div>
              <div className="flex items-center gap-2">
                {statusIcon(comp.status)}
                <p className="text-xs text-zinc-500">{comp.message}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Model Health */}
      <div>
        <h3 className="text-sm font-semibold text-zinc-400 uppercase tracking-wider mb-3">Model Health</h3>
        <div className="space-y-3">
          {mockModels.map((model) => (
            <div key={model.modelId}>
              <button
                onClick={() => setExpanded(expanded === model.modelId ? null : model.modelId)}
                className={cn(
                  "w-full glass rounded-xl p-5 text-left transition-all glass-hover border-l-4",
                  statusBorder(model.status)
                )}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    {statusIcon(model.status)}
                    <div>
                      <h4 className="font-medium text-white">{model.modelId}</h4>
                      <div className="flex items-center gap-4 text-xs text-zinc-500 mt-1">
                        <span className="flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {model.latency}ms
                        </span>
                        <span>{(model.errorRate * 100).toFixed(0)}% errors</span>
                        <span>{model.uptime}% uptime</span>
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-2xl font-bold text-white">{(model.score * 100).toFixed(0)}%</div>
                    <p className="text-xs text-zinc-500">Health Score</p>
                  </div>
                </div>
              </button>

              {/* Expanded details */}
              {expanded === model.modelId && (
                <div className="glass rounded-b-xl border-t-0 -mt-1 p-5 grid grid-cols-2 md:grid-cols-3 gap-4">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                      <span className="text-sm font-medium text-white">Accuracy</span>
                    </div>
                    <p className="text-xs text-zinc-500">{(model.score * 100).toFixed(0)}% accuracy</p>
                  </div>
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <Clock className="h-4 w-4 text-emerald-400" />
                      <span className="text-sm font-medium text-white">Latency</span>
                    </div>
                    <p className="text-xs text-zinc-500">P99: {model.latency}ms</p>
                  </div>
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      {model.status === "healthy"
                        ? <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                        : <AlertTriangle className="h-4 w-4 text-amber-400" />
                      }
                      <span className="text-sm font-medium text-white">Drift</span>
                    </div>
                    <p className="text-xs text-zinc-500">
                      {model.status === "healthy" ? "Drift: 0.05" : "Drift: 0.32"}
                    </p>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Summary row */}
      <div className="text-xs text-zinc-500 text-center">
        {mockModels.length} models monitored &mdash;
        <span className="text-emerald-400"> {healthy} healthy</span> &mdash;
        <span className="text-amber-400"> {degraded} degraded</span> &mdash;
        <span className="text-rose-400"> {unhealthy} unhealthy</span>
      </div>
    </div>
  )
}
