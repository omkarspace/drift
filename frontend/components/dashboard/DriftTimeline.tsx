"use client"

import { useEffect, useState } from "react"
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine } from "recharts"
import { AlertTriangle, TrendingUp } from "lucide-react"
import { cn } from "@/lib/utils"

interface DriftEvent {
  timestamp: string
  driftScore: number
  alert?: boolean
}

interface DriftTimelineProps {
  data: DriftEvent[]
  threshold?: number
  className?: string
  onPointClick?: (event: DriftEvent) => void
}

export function DriftTimeline({
  data,
  threshold = 0.3,
  className,
  onPointClick,
}: DriftTimelineProps) {
  const [animatedData, setAnimatedData] = useState<DriftEvent[]>([])

  useEffect(() => {
    if (data.length === 0) return
    
    let index = 0
    const timer = setInterval(() => {
      if (index < data.length) {
        setAnimatedData(data.slice(0, index + 1))
        index++
      } else {
        clearInterval(timer)
      }
    }, 100)

    return () => clearInterval(timer)
  }, [data])

  const formatTime = (timestamp: string) => {
    const date = new Date(timestamp)
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  }

  if (data.length === 0) {
    return (
      <div className={cn("flex items-center justify-center h-48 text-muted-foreground", className)}>
        <TrendingUp className="h-5 w-5 mr-2" />
        No drift data available
      </div>
    )
  }

  return (
    <div className={cn("w-full relative group/chart", className)}>
      <ResponsiveContainer width="100%" height={260}>
        <AreaChart data={animatedData} margin={{ top: 20, right: 10, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="driftGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.3}/>
              <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0}/>
            </linearGradient>
            <linearGradient id="alertGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="hsl(var(--destructive))" stopOpacity={0.4}/>
              <stop offset="95%" stopColor="hsl(var(--destructive))" stopOpacity={0}/>
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="4 4" stroke="hsl(var(--muted))" vertical={false} opacity={0.3} />
          <XAxis 
            dataKey="timestamp" 
            tickFormatter={formatTime}
            stroke="hsl(var(--muted-foreground))"
            fontSize={10}
            axisLine={false}
            tickLine={false}
            tickMargin={12}
            className="font-bold uppercase tracking-widest opacity-50"
          />
          <YAxis 
            stroke="hsl(var(--muted-foreground))"
            fontSize={10}
            domain={[0, 1]}
            axisLine={false}
            tickLine={false}
            tickFormatter={(value) => `${(value * 100).toFixed(0)}%`}
            className="font-bold opacity-50"
          />
          <Tooltip
            cursor={{ stroke: 'hsl(var(--primary))', strokeWidth: 1, strokeDasharray: '4 4' }}
            content={({ active, payload }) => {
              if (active && payload && payload.length) {
                const data = payload[0].payload as DriftEvent
                const isAbove = data.driftScore > threshold
                return (
                    <div className="premium-card glass-strong border-border/40 p-4 shadow-2xl animate-scale-in min-w-[180px]">
                      <div className="flex items-center justify-between mb-3 border-b border-white/5 pb-2">
                         <span className="text-[10px] font-black text-muted-foreground/50 uppercase tracking-[0.2em]">Diagnostic Tip</span>
                         <span className="text-[10px] font-mono text-muted-foreground">{formatTime(data.timestamp)}</span>
                      </div>
                      <div className="space-y-3">
                        <div className="flex items-baseline justify-between">
                          <span className="text-xs font-bold text-muted-foreground">Drift Magnitude</span>
                          <span className={cn(
                            "text-xl font-black tracking-tighter",
                            isAbove ? "text-rose-400" : "text-emerald-400"
                          )}>
                            {(data.driftScore * 100).toFixed(1)}%
                          </span>
                        </div>
                        <div className="w-full bg-white/5 h-1.5 rounded-full overflow-hidden">
                          <div 
                            className={cn("h-full transition-all duration-1000", isAbove ? "bg-rose-500" : "bg-emerald-500")}
                            style={{ width: `${data.driftScore * 100}%` }}
                          />
                        </div>
                      </div>
                      {data.alert && (
                        <div className="flex items-center gap-2 mt-4 p-2 rounded-lg bg-rose-500/10 border border-rose-500/20">
                          <AlertTriangle className="h-3 w-3 text-rose-400" />
                          <span className="text-[9px] text-rose-400 font-black uppercase tracking-widest">Breach Detected</span>
                        </div>
                      )}
                    </div>
                )
              }
              return null
            }}
          />
          <ReferenceLine 
            y={threshold} 
            stroke="hsl(var(--destructive))" 
            strokeDasharray="8 8"
            strokeWidth={1}
            opacity={0.4}
            label={{ 
              value: 'CRITICAL THRESHOLD', 
              fill: 'hsl(var(--destructive))', 
              fontSize: 9, 
              position: 'insideBottomRight',
              className: 'font-black tracking-[0.3em] opacity-50 translate-y-[-10px]'
            }}
          />
          <Area
            type="monotone"
            dataKey="driftScore"
            stroke="hsl(var(--primary))"
            strokeWidth={3}
            fillOpacity={1}
            fill="url(#driftGradient)"
            dot={(props: any) => {
              const { cx, cy, payload } = props
              const isAlert = payload.alert
              const isAbove = payload.driftScore > threshold
              
              if (!isAlert && !isAbove) return null // Hide non-significant dots for cleaner look
              
              return (
                <g className="cursor-pointer group/dot" onClick={() => onPointClick?.(payload)}>
                  <circle
                    cx={cx}
                    cy={cy}
                    r={isAbove ? 6 : 4}
                    fill={isAbove ? "hsl(var(--destructive))" : "hsl(var(--primary))"}
                    stroke="hsl(var(--background))"
                    strokeWidth={2}
                    className="transition-all duration-300 group-hover/dot:r-8"
                  />
                  {isAbove && (
                    <circle
                      cx={cx}
                      cy={cy}
                      r={10}
                      fill={isAbove ? "hsl(var(--destructive))" : "hsl(var(--primary))"}
                      className="animate-pulse opacity-20 pointer-events-none"
                    />
                  )}
                </g>
              )
            }}
            activeDot={{ 
              r: 8, 
              strokeWidth: 2, 
              stroke: 'hsl(var(--background))',
              className: "shadow-2xl"
            }}
            animationDuration={1500}
            animationEasing="cubic-bezier(0.16, 1, 0.3, 1)"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}