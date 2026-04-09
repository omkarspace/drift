"use client"

import { useEffect, useState } from "react"
import { Activity, ShieldCheck, CheckCircle2, AlertTriangle, XCircle } from "lucide-react"

interface ModelHealthScoreProps {
  modelId?: string
  compact?: boolean
}

export function ModelHealthScore({ modelId = "default", compact = false }: ModelHealthScoreProps) {
  const [data, setData] = useState<any>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function fetchHealth() {
      try {
        const res = await fetch('http://localhost:8000/analytics/health')
        const json = await res.json()
        setData(json)
      } catch (err) {
        console.error("Health score fetch failed", err)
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

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'healthy': return <CheckCircle2 className="h-4 w-4 text-emerald-500" />
      case 'warning': return <AlertTriangle className="h-4 w-4 text-amber-500" />
      case 'critical': return <XCircle className="h-4 w-4 text-rose-500" />
      default: return null
    }
  }

  if (loading) {
    return (
      <div className="flex h-48 items-center justify-center glass rounded-2xl">
        <div className="w-8 h-8 rounded-full border-2 border-primary/30 border-t-primary animate-spin" />
      </div>
    )
  }

  const score = data?.score || 0
  const circumference = 2 * Math.PI * 45
  const offset = circumference - (score / 100) * circumference

  if (compact) {
    return (
      <div className="flex items-center gap-2">
        <span className={`text-lg font-bold ${getStatusColor(data?.status)}`}>{score}</span>
      </div>
    )
  }

  return (
    <div className="glass-strong rounded-2xl p-6 relative overflow-hidden group">
      <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity">
         <ShieldCheck className="h-24 w-24" />
      </div>

      <div className="flex items-center justify-between mb-6 relative z-10">
        <div className="flex items-center gap-2">
          <Activity className="h-5 w-5 text-primary" />
          <h3 className="font-black text-sm uppercase tracking-widest">Master Health Intelligence</h3>
        </div>
        <div className="flex items-center gap-1 bg-background/50 px-2 py-1 rounded-full border border-border/40">
           {getStatusIcon(data?.status)}
           <span className="text-[10px] font-black uppercase tracking-tighter capitalize">{data?.status}</span>
        </div>
      </div>

      <div className="flex flex-col lg:flex-row items-center gap-8 relative z-10">
        <div className="relative h-28 w-28 sm:h-32 sm:w-32 flex-shrink-0">
          <svg className="h-full w-full -rotate-90 transform">
            <circle
              cx="50%"
              cy="50%"
              r="40"
              fill="transparent"
              stroke="currentColor"
              strokeWidth="8"
              className="text-muted/10"
            />
            <circle
              cx="50%"
              cy="50%"
              r="40"
              fill="transparent"
              stroke="currentColor"
              strokeWidth="8"
              strokeDasharray={circumference}
              strokeDashoffset={offset}
              strokeLinecap="round"
              className={`${getStatusColor(data?.status)} transition-all duration-1000 ease-out`}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-2xl sm:text-3xl font-black">{score}</span>
            <span className="text-[10px] uppercase font-bold text-muted-foreground tracking-tighter">Score</span>
          </div>
        </div>

        <div className="flex-1 space-y-4 w-full">
           <div className="space-y-1">
              <div className="flex justify-between text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
                 <span>Tabular Drift</span>
                 <span>{data?.tabular_component}/100</span>
              </div>
              <div className="h-1.5 w-full bg-muted/20 rounded-full overflow-hidden">
                 <div className="h-full bg-primary/40 rounded-full transition-all duration-1000" style={{ width: `${data?.tabular_component}%` }} />
              </div>
           </div>
           <div className="space-y-1">
              <div className="flex justify-between text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
                 <span>LLM Quality</span>
                 <span>{data?.llm_component}/100</span>
              </div>
              <div className="h-1.5 w-full bg-muted/20 rounded-full overflow-hidden">
                 <div className="h-full bg-primary/40 rounded-full transition-all duration-1000" style={{ width: `${data?.llm_component}%` }} />
              </div>
           </div>
           <div className="space-y-1">
              <div className="flex justify-between text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
                 <span>Inference Accuracy</span>
                 <span>{data?.accuracy_component}/100</span>
              </div>
              <div className="h-1.5 w-full bg-muted/20 rounded-full overflow-hidden">
                 <div className="h-full bg-primary/40 rounded-full transition-all duration-1000" style={{ width: `${data?.accuracy_component}%` }} />
              </div>
           </div>
        </div>
      </div>
    </div>
  )
}