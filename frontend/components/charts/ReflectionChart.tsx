"use client"

import { useEffect, useState } from "react"
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
} from "recharts"
import { CheckCircle2, AlertTriangle, XCircle, Activity } from "lucide-react"

interface ReflectionChartProps {
  title: string
  metric: string
  feature?: string
  thresholds?: {
    warning: number
    critical: number
  }
}

export function ReflectionChart({ title, metric, feature, thresholds }: ReflectionChartProps) {
  const [data, setData] = useState<{ time: string; value: number }[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    // Generate some mock data for the visualization preview
    const mockData = Array.from({ length: 24 }).map((_, i) => ({
      time: `${i}:00`,
      value: 0.1 + Math.random() * 0.3 + (i > 15 ? 0.2 : 0) // Simulating a spike later in the day
    }))
    
    const timer = setTimeout(() => {
      setData(mockData)
      setLoading(false)
    }, 800)

    return () => clearTimeout(timer)
  }, [metric, feature])

  const getStatusIcon = () => {
    if (!thresholds || data.length === 0) return null
    const latestValue = data[data.length - 1].value
    
    if (latestValue >= thresholds.critical) return <XCircle className="h-3.5 w-3.5 text-rose-500" />
    if (latestValue >= thresholds.warning) return <AlertTriangle className="h-3.5 w-3.5 text-amber-500" />
    return <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
  }

  const getStatusBadge = () => {
    if (!thresholds || data.length === 0) return null
    const latestValue = data[data.length - 1].value
    
    if (latestValue >= thresholds.critical) return "border-rose-500/20 bg-rose-500/10 text-rose-500"
    if (latestValue >= thresholds.warning) return "border-amber-500/20 bg-amber-500/10 text-amber-500"
    return "border-emerald-500/20 bg-emerald-500/10 text-emerald-500"
  }

  if (loading) {
    return (
      <div className="rounded-2xl border border-border/30 bg-card/40 backdrop-blur-sm p-4">
        <div className="flex items-center gap-2 mb-4">
          <div className="h-4 w-4 rounded bg-muted/20 animate-pulse" />
          <div className="h-4 w-24 bg-muted/20 animate-pulse rounded" />
        </div>
        <div className="h-[200px] w-full flex items-center justify-center">
          <div className="h-full w-full bg-muted/10 animate-pulse rounded-xl" />
        </div>
      </div>
    )
  }

  return (
    <div className="group rounded-2xl border border-border/30 bg-card/40 backdrop-blur-sm p-4 transition-all duration-300 hover:border-border/50 hover:shadow-lg hover:shadow-black/5">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          {feature ? (
            <span className="text-sm">🧬</span>
          ) : (
            <Activity className="h-4 w-4 text-indigo-400" />
          )}
          <h3 className="font-bold text-[13px] tracking-tight text-foreground/90">
            {title}
          </h3>
        </div>
        {thresholds && (
          <div className={`flex items-center gap-1 rounded-full border px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider ${getStatusBadge()}`}>
            {getStatusIcon()}
            <span>Live</span>
          </div>
        )}
      </div>
      
      <div className="h-[180px] w-full -ml-2">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
            <defs>
              <linearGradient id={`gradient-${feature || 'main'}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="oklch(0.6 0.18 270)" stopOpacity={0.3}/>
                <stop offset="95%" stopColor="oklch(0.6 0.18 270)" stopOpacity={0}/>
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,255,255,0.04)" />
            <XAxis 
              dataKey="time" 
              tick={{ fontSize: 9, fill: 'oklch(0.7 0.05 270)' }} 
              axisLine={false}
              tickLine={false}
              dy={10}
            />
            <YAxis 
              domain={[0, 1]} 
              tick={{ fontSize: 9, fill: 'oklch(0.7 0.05 270)' }}
              axisLine={false}
              tickLine={false}
              dx={-10}
            />
            <Tooltip 
              cursor={{ stroke: 'rgba(255,255,255,0.1)', strokeWidth: 1, strokeDasharray: '4 4' }}
              contentStyle={{ 
                background: 'oklch(0.15 0.01 270)', 
                border: '1px solid border',
                borderColor: 'rgba(255,255,255,0.1)',
                borderRadius: '12px', 
                fontSize: '11px',
                padding: '8px 12px',
                boxShadow: '0 10px 40px -10px rgba(0,0,0,0.5)',
              }}
              itemStyle={{ color: 'var(--foreground)' }}
            />
            {thresholds && (
              <>
                <ReferenceLine 
                  y={thresholds.warning} 
                  stroke="oklch(0.7 0.15 70)" // Amber
                  strokeDasharray="4 4" 
                  strokeWidth={1}
                  opacity={0.5}
                />
                <ReferenceLine 
                  y={thresholds.critical} 
                  stroke="oklch(0.6 0.2 20)" // Rose
                  strokeDasharray="4 4" 
                  strokeWidth={1}
                  opacity={0.5}
                />
              </>
            )}
            <Line
              type="monotone"
              dataKey="value"
              stroke="oklch(0.6 0.18 270)" // Indigo
              strokeWidth={2}
              dot={false}
              activeDot={{ r: 4, strokeWidth: 0, fill: 'oklch(0.6 0.18 270)' }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}