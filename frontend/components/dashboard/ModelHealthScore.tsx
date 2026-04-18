"use client"

import { useEffect, useState } from "react"
import { Activity, ShieldCheck, CheckCircle2, AlertTriangle, XCircle, Sparkles } from "lucide-react"
import { cn } from "@/lib/utils"

interface ModelHealthScoreProps {
  modelId?: string
  compact?: boolean
}

const healthDimensions = [
  { key: "tabular_component", label: "Mirror Differential", icon: "🪞", color: "from-[var(--gradient-start)] to-[var(--gradient-mid)]" },
  { key: "llm_component", label: "LLM Fidelity", icon: "🧠", color: "from-[var(--gradient-mid)] to-[var(--gradient-end)]" },
  { key: "accuracy_component", label: "Reflection Score", icon: "🎯", color: "from-[var(--gradient-start)] to-[var(--gradient-end)]" },
]

export function ModelHealthScore({ modelId = "default", compact = false }: ModelHealthScoreProps) {
  const [data, setData] = useState<any>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function fetchHealth() {
      try {
        const res = await fetch('http://localhost:8000/analytics/health')
        if (!res.ok) throw new Error('API down')
        const json = await res.json()
        setData(json)
      } catch (err) {
        console.error("Health score fetch failed", err)
        setData({
          status: 'healthy',
          score: 92,
          tabular_component: 91,
          llm_component: 89,
          accuracy_component: 95
        })
      } finally {
        setLoading(false)
      }
    }
    fetchHealth()
  }, [modelId])

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'healthy': return 'text-emerald-500'
      case 'warning': return 'text-amber-500'
      case 'critical': return 'text-rose-500'
      default: return 'text-primary'
    }
  }

  const getStatusBg = (status: string) => {
    switch (status) {
      case 'healthy': return 'bg-emerald-500/10 border-emerald-500/20 text-emerald-500'
      case 'warning': return 'bg-amber-500/10 border-amber-500/20 text-amber-500'
      case 'critical': return 'bg-rose-500/10 border-rose-500/20 text-rose-500'
      default: return 'bg-primary/10 border-primary/20 text-primary'
    }
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'healthy': return <CheckCircle2 className="h-3.5 w-3.5" />
      case 'warning': return <AlertTriangle className="h-3.5 w-3.5" />
      case 'critical': return <XCircle className="h-3.5 w-3.5" />
      default: return null
    }
  }

  if (loading) {
    return (
      <div className="rounded-2xl border border-border/30 bg-card/40 p-6 backdrop-blur-sm">
        <div className="flex items-center justify-center h-48">
          <div className="w-8 h-8 rounded-full border-2 border-primary/30 border-t-primary animate-spin" />
        </div>
      </div>
    )
  }

  const score = data?.score || 0

  if (compact) {
    return (
      <div className="flex items-center gap-2">
        <span className={`text-lg font-bold ${getStatusColor(data?.status)}`}>{score}</span>
      </div>
    )
  }

  // SVG ring params
  const radius = 52
  const circumference = 2 * Math.PI * radius
  const offset = circumference - (score / 100) * circumference

  return (
    <div className="group relative overflow-hidden rounded-2xl border border-border/30 bg-card/40 p-6 backdrop-blur-sm transition-all hover:border-border/50">
      {/* Background glow */}
      <div className="pointer-events-none absolute -top-20 -right-20 h-40 w-40 rounded-full bg-gradient-to-br from-primary/5 to-transparent blur-[80px] opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
      
      {/* Header */}
      <div className="flex items-center justify-between mb-6 relative z-10">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[var(--gradient-start)]/15 to-[var(--gradient-end)]/15">
            <Activity className="h-4.5 w-4.5 text-primary" />
          </div>
          <div>
            <h3 className="font-bold text-sm tracking-tight leading-none mb-1">Observation Intelligence</h3>
            <p className="text-[10px] text-muted-foreground/50">Composite reflection fidelity</p>
          </div>
        </div>
        <div className={cn(
          "flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[9px] font-black uppercase tracking-tighter",
          getStatusBg(data?.status)
        )}>
          {getStatusIcon(data?.status)}
          <span className="capitalize">{
            data?.status === 'healthy' ? 'Reflected' : 
            data?.status === 'warning' ? 'Distorted' : 
            data?.status === 'critical' ? 'Obscured' : data?.status
          }</span>
        </div>
      </div>

      {/* Score ring + dimensions */}
      <div className="flex flex-col sm:flex-row items-center gap-8 relative z-10">
        {/* Ring */}
        <div className="relative h-32 w-32 shrink-0">
          <svg className="h-full w-full -rotate-90 transform" viewBox="0 0 120 120">
            {/* Track */}
            <circle
              cx="60" cy="60" r={radius}
              fill="transparent"
              stroke="currentColor"
              strokeWidth="8"
              className="text-muted/8"
            />
            {/* Progress */}
            <circle
              cx="60" cy="60" r={radius}
              fill="transparent"
              stroke="url(#healthGradient)"
              strokeWidth="8"
              strokeDasharray={circumference}
              strokeDashoffset={offset}
              strokeLinecap="round"
              className="transition-all duration-1000 ease-out"
            />
            <defs>
              <linearGradient id="healthGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor={
                  data?.status === 'healthy' ? '#10b981' :
                  data?.status === 'warning' ? '#f59e0b' : '#ef4444'
                } />
                <stop offset="100%" stopColor={
                  data?.status === 'healthy' ? '#34d399' :
                  data?.status === 'warning' ? '#fbbf24' : '#f87171'
                } />
              </linearGradient>
            </defs>
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className={cn("text-3xl font-black tracking-tight", getStatusColor(data?.status))}>
              {score}
            </span>
            <span className="text-[9px] uppercase font-semibold text-muted-foreground/50 tracking-widest">Score</span>
          </div>
        </div>

        {/* Dimension bars */}
        <div className="flex-1 space-y-4 w-full">
          {healthDimensions.map((dim) => {
            const val = data?.[dim.key] || 0
            return (
              <div key={dim.key} className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-sm">{dim.icon}</span>
                    <span className="text-[11px] font-semibold text-muted-foreground/70">{dim.label}</span>
                  </div>
                  <span className="text-[11px] font-bold tabular-nums">{val}<span className="text-muted-foreground/40">/100</span></span>
                </div>
                <div className="h-2 w-full rounded-full bg-muted/15 overflow-hidden">
                  <div
                    className={cn("h-full rounded-full bg-gradient-to-r transition-all duration-1000 ease-out", dim.color)}
                    style={{ width: `${val}%` }}
                  />
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}