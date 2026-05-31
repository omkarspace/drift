"use client"

import { Suspense } from "react"
import {
  Activity,
  TrendingUp,
  TrendingDown,
  Minus,
  Clock,
  AlertTriangle,
} from "lucide-react"
import { MirrorRing } from "@/components/dashboard/MirrorRing"
import { TimeRangePicker } from "@/components/dashboard/TimeRangePicker"
import { useDriftData } from "@/hooks/use-drift-data"
import { cn } from "@/lib/utils"

const featureDriftData = [
  { feature: "feature_income", score: 0.08, trend: "up" as const },
  { feature: "feature_age", score: 0.03, trend: "stable" as const },
  { feature: "feature_credit_score", score: 0.22, trend: "up" as const },
  { feature: "feature_loan_amount", score: 0.05, trend: "down" as const },
  { feature: "feature_employment_length", score: 0.01, trend: "stable" as const },
]

const driftEvents = [
  { model: "Fraud Detector", feature: "feature_credit_score", from: "0.08", to: "0.22", time: "2 mins ago", severity: "critical" as const },
  { model: "Churn Predictor", feature: "feature_income", from: "0.04", to: "0.08", time: "15 mins ago", severity: "warning" as const },
  { model: "Fraud Detector", feature: "feature_age", from: "0.01", to: "0.03", time: "1 hour ago", severity: "info" as const },
]

function DriftBar({ label, score }: { label: string; score: number }) {
  const color = score > 0.2 ? "bg-rose-500" : score > 0.1 ? "bg-amber-400" : "bg-emerald-400"
  return (
    <div className="flex items-center gap-3">
      <span className="text-sm text-zinc-400 w-40 flex-shrink-0">{label}</span>
      <div className="flex-1 h-2 rounded-full bg-white/5 overflow-hidden">
        <div className={cn("h-full rounded-full transition-all duration-700", color)} style={{ width: `${Math.min(score * 100, 100)}%` }} />
      </div>
      <span className="text-sm text-zinc-500 w-12 text-right">{(score * 100).toFixed(0)}%</span>
    </div>
  )
}

export default function DriftPage() {
  const { data, isLoading, error } = useDriftData()

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Drift</h1>
          <p className="text-sm text-zinc-400 mt-1">Monitor feature and model drift across your deployments</p>
        </div>
        <Suspense fallback={<div className="h-9 w-48 bg-white/5 rounded-lg animate-pulse" />}>
          <TimeRangePicker />
        </Suspense>
      </div>

      {/* Summary */}
      <div className="glass rounded-2xl p-6 relative overflow-hidden">
        <div className="gradient-orb w-64 h-64 bg-emerald-400/5 top-[-80px] left-[-80px]" />
        <div className="relative z-10 flex items-center gap-6">
          <div className="relative">
            <MirrorRing score={data?.overallScore ?? 0} size="lg" />
            <div className="absolute inset-0 flex items-center justify-center">
              <span className="text-3xl font-bold text-white">{data?.overallScore ?? "--"}</span>
            </div>
          </div>
          <div>
            <p className="text-sm text-zinc-500 mb-1">Reflection Score</p>
            <p className={cn(
              "text-lg font-semibold",
              data?.overallStatus === "healthy" ? "text-emerald-400" :
              data?.overallStatus === "warning" ? "text-amber-400" : "text-rose-400"
            )}>
              {isLoading ? "Loading..." : data?.message || "All models stable"}
            </p>
            <p className="text-xs text-zinc-500 mt-1">{data?.models.length || 0} models monitored</p>
          </div>
        </div>
      </div>

      {/* Two-panel */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Feature Drift */}
        <div className="glass rounded-xl p-6">
          <h3 className="text-lg font-semibold text-white mb-4">Feature Drift</h3>
          {isLoading ? (
            <div className="space-y-3 animate-pulse">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="h-6 bg-white/5 rounded" />
              ))}
            </div>
          ) : (
            <div className="space-y-4">
              {featureDriftData.map((d) => (
                <DriftBar key={d.feature} label={d.feature} score={d.score} />
              ))}
            </div>
          )}
        </div>

        {/* Model Drift */}
        <div className="glass rounded-xl p-6">
          <h3 className="text-lg font-semibold text-white mb-4">Model Drift</h3>
          {isLoading ? (
            <div className="space-y-3 animate-pulse">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="h-12 bg-white/5 rounded" />
              ))}
            </div>
          ) : data?.models.length === 0 ? (
            <div className="text-center py-8">
              <Activity className="h-8 w-8 mx-auto mb-2 text-zinc-600" />
              <p className="text-sm text-zinc-500">No drift detected</p>
            </div>
          ) : (
            <div className="space-y-3">
              {data?.models.map((m) => (
                <div key={m.modelId} className="flex items-center justify-between py-2 border-b border-white/5 last:border-0">
                  <div>
                    <p className="text-sm text-white font-medium">{m.modelName}</p>
                    <p className="text-xs text-zinc-500">{m.lastChecked}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={cn(
                      "text-sm font-medium",
                      m.status === "healthy" ? "text-emerald-400" :
                      m.status === "degraded" ? "text-amber-400" : "text-rose-400"
                    )}>
                      {(m.score * 100).toFixed(0)}%
                    </span>
                    {m.score > 0.1 ? (
                      <TrendingUp className="h-4 w-4 text-rose-400" />
                    ) : m.score > 0.05 ? (
                      <Minus className="h-4 w-4 text-amber-400" />
                    ) : (
                      <TrendingDown className="h-4 w-4 text-emerald-400" />
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Timeline */}
      <div className="glass rounded-xl p-6">
        <h3 className="text-lg font-semibold text-white mb-4">Drift Timeline</h3>
        <div className="space-y-3">
          {driftEvents.map((event, i) => (
            <div key={i} className="flex items-center justify-between py-3 border-b border-white/5 last:border-0">
              <div className="flex items-center gap-3">
                <div className={cn(
                  "w-2 h-2 rounded-full",
                  event.severity === "critical" ? "bg-rose-500" :
                  event.severity === "warning" ? "bg-amber-400" : "bg-emerald-400"
                )} />
                <div>
                  <p className="text-sm text-white">
                    <span className="font-medium">{event.model}</span> &mdash; {event.feature}
                  </p>
                  <p className="text-xs text-zinc-500">
                    {event.from} &rarr; {event.to}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className={cn(
                  "px-2 py-0.5 rounded text-xs font-medium",
                  event.severity === "critical" ? "bg-rose-500/20 text-rose-400" :
                  event.severity === "warning" ? "bg-amber-400/20 text-amber-400" :
                  "bg-emerald-400/20 text-emerald-400"
                )}>
                  {event.severity}
                </span>
                <span className="text-xs text-zinc-500 flex items-center gap-1">
                  <Clock className="h-3 w-3" />
                  {event.time}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
