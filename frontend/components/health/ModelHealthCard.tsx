"use client"

import { CheckCircle, AlertTriangle, XCircle, TrendingUp, TrendingDown, Minus, Activity } from "lucide-react"
import { cn } from "@/lib/utils"

interface ModelHealthCardProps {
  model?: {
    model_name: string
    health_score: number
    status_color: string
    status_message: string
    trend: string
    metrics: {
      fidelity: string
      distortion: string
      observations_today: number
    }
  }
}

export function ModelHealthCard({ model }: ModelHealthCardProps) {
  const defaultModel = {
    model_name: "No Model",
    health_score: 0,
    status_color: "gray",
    status_message: "No model data available",
    trend: "stable",
    metrics: { fidelity: "--", distortion: "--", observations_today: 0 }
  }

  const data = model || defaultModel

  const getStatusColors = (color: string) => {
    switch (color) {
      case "green": return "border-emerald-500/20 from-emerald-500/10 to-transparent text-emerald-400"
      case "yellow": return "border-amber-500/20 from-amber-500/10 to-transparent text-amber-400"
      case "orange": return "border-orange-500/20 from-orange-500/10 to-transparent text-orange-400"
      case "red": return "border-rose-500/20 from-rose-500/10 to-transparent text-rose-400"
      default: return "border-[var(--border)] from-[var(--gradient-start)]/5 to-transparent text-primary"
    }
  }

  const getStatusIcon = (color: string) => {
    switch (color) {
      case "green": return <CheckCircle className="h-5 w-5" />
      case "yellow": return <AlertTriangle className="h-5 w-5" />
      case "orange": 
      case "red": return <XCircle className="h-5 w-5" />
      default: return <Activity className="h-5 w-5" />
    }
  }

  const getTrendIcon = (trend: string) => {
    switch (trend) {
      case "improving": return <TrendingUp className="h-4 w-4 text-emerald-400" />
      case "degrading": return <TrendingDown className="h-4 w-4 text-rose-400" />
      default: return <Minus className="h-4 w-4 text-muted-foreground/50" />
    }
  }

  const radius = 38
  const circumference = 2 * Math.PI * radius
  const strokeDashoffset = circumference - (data.health_score / 100) * circumference

  return (
    <div className={cn(
      "premium-card glass-strong p-6 bg-gradient-to-br border transition-all duration-500 hover:scale-[1.02] group",
      getStatusColors(data.status_color)
    )}>
      <div className="flex items-start justify-between mb-6">
        <div className="space-y-3">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-background/40 border border-current shadow-lg shadow-current/10 group-hover:scale-110 transition-transform duration-500">
              {getStatusIcon(data.status_color)}
            </div>
            <div>
              <h3 className="font-bold text-lg text-foreground group-hover:translate-x-1 transition-transform duration-500">{data.model_name}</h3>
              <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground/60">
                <span>Reflection Target</span>
                <span className="h-1 w-1 rounded-full bg-border" />
                {getTrendIcon(data.trend)}
              </div>
            </div>
          </div>
        </div>
        
        <div className="relative w-20 h-20 -mr-2">
          <svg className="w-20 h-20 transform -rotate-90 drop-shadow-[0_0_8px_rgba(0,0,0,0.2)]">
            <circle cx="40" cy="40" r={radius} stroke="currentColor" strokeWidth="6" fill="none" className="opacity-10" />
            <circle
              cx="40" cy="40" r={radius} stroke="currentColor" strokeWidth="6" fill="none"
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              strokeLinecap="round"
              className="transition-all duration-1000 ease-out"
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center pt-0.5">
            <span className="text-xl font-black text-foreground">{data.health_score}</span>
            <span className="text-[8px] font-bold text-muted-foreground/40 uppercase tracking-tighter">Score</span>
          </div>
        </div>
      </div>

      <div className="glass-mild rounded-xl p-4 mb-6 border border-border/10">
        <p className="text-xs text-muted-foreground/80 leading-relaxed font-medium">
          {data.status_message}
        </p>
      </div>

      <div className="grid grid-cols-3 gap-3 mb-6">
        {[
          { label: "Fidelity", value: data.metrics.fidelity },
          { label: "Distortion", value: data.metrics.distortion },
          { label: "Observations", value: data.metrics.observations_today.toLocaleString() }
        ].map((m, i) => (
          <div key={i} className="text-center p-2.5 rounded-xl bg-background/30 border border-border/5 group-hover:bg-background/40 transition-colors duration-500">
            <p className="text-[10px] font-bold text-muted-foreground/40 uppercase tracking-widest mb-1">{m.label}</p>
            <p className="font-bold text-sm text-foreground">{m.value}</p>
          </div>
        ))}
      </div>

      <div className="flex gap-3">
        <button className="flex-1 py-2.5 px-4 text-xs font-bold rounded-xl bg-foreground/5 hover:bg-foreground/10 border border-foreground/5 text-foreground transition-all duration-500 hover:shadow-lg">
          REFLECT
        </button>
        <button className="flex-1 py-2.5 px-4 text-xs font-bold rounded-xl bg-gradient-to-r from-[var(--gradient-start)] to-[var(--gradient-end)] text-white hover:opacity-90 transition-all duration-500 shadow-lg shadow-primary/20">
          ALERTS
        </button>
      </div>
    </div>
  )
}