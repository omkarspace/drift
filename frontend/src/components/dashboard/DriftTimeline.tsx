"use client"

import { useEffect, useState } from "react"
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine } from "recharts"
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

  const formatDate = (timestamp: string) => {
    const date = new Date(timestamp)
    return date.toLocaleDateString([], { month: 'short', day: 'numeric' })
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
    <div className={cn("w-full", className)}>
      <ResponsiveContainer width="100%" height={200}>
        <LineChart data={animatedData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--muted))" opacity={0.5} />
          <XAxis 
            dataKey="timestamp" 
            tickFormatter={formatTime}
            stroke="hsl(var(--muted-foreground))"
            fontSize={12}
            tickMargin={8}
          />
          <YAxis 
            stroke="hsl(var(--muted-foreground))"
            fontSize={12}
            domain={[0, 1]}
            tickFormatter={(value) => `${(value * 100).toFixed(0)}%`}
          />
          <Tooltip
            content={({ active, payload }) => {
              if (active && payload && payload.length) {
                const data = payload[0].payload as DriftEvent
                return (
                  <div className="bg-popover border rounded-lg p-3 shadow-lg">
                    <p className="text-sm font-medium">
                      {formatDate(data.timestamp)} {formatTime(data.timestamp)}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      Drift: {(data.driftScore * 100).toFixed(1)}%
                    </p>
                    {data.alert && (
                      <p className="text-xs text-destructive flex items-center gap-1 mt-1">
                        <AlertTriangle className="h-3 w-3" /> Alert triggered
                      </p>
                    )}
                  </div>
                )
              }
              return null
            }}
          />
          <ReferenceLine 
            y={threshold} 
            stroke="hsl(var(--danger))" 
            strokeDasharray="5 5"
            label={{ value: 'Threshold', fill: 'hsl(var(--danger))', fontSize: 10 }}
          />
          <Line
            type="monotone"
            dataKey="driftScore"
            stroke="hsl(var(--primary))"
            strokeWidth={2}
            dot={(props: any) => {
              const { cx, cy, payload } = props
              const isAlert = payload.alert
              const isAbove = payload.driftScore > threshold
              
              return (
                <circle
                  cx={cx}
                  cy={cy}
                  r={isAlert ? 6 : 4}
                  fill={isAbove ? "hsl(var(--danger))" : "hsl(var(--primary))"}
                  stroke="hsl(var(--background))"
                  strokeWidth={2}
                  className="cursor-pointer hover:r-8 transition-all"
                  onClick={() => onPointClick?.(payload)}
                />
              )
            }}
            activeDot={{ r: 8, strokeWidth: 2 }}
            animationDuration={1000}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}
