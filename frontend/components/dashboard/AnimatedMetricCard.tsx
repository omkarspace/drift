"use client"

import { useEffect, useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { cn } from "@/lib/utils"
import { TrendingUp, TrendingDown, Minus } from "lucide-react"

type FormatType = "percent" | "number" | "currency" | "duration"

interface AnimatedMetricCardProps {
  label: string
  value: number | null
  format?: FormatType
  trend?: number
  trendWindow?: string
  sparkline?: number[]
  onClick?: () => void
  className?: string
}

export function AnimatedMetricCard({
  label,
  value,
  format = "percent",
  trend,
  trendWindow,
  sparkline,
  onClick,
  className,
}: AnimatedMetricCardProps) {
  const [displayValue, setDisplayValue] = useState(0)

  useEffect(() => {
    if (value === null) {
      setDisplayValue(0)
      return
    }

    const duration = 1500
    const steps = 60
    const increment = value / steps
    let current = 0

    const timer = setInterval(() => {
      current += increment
      if (current >= value) {
        setDisplayValue(value)
        clearInterval(timer)
      } else {
        setDisplayValue(current)
      }
    }, duration / steps)

    return () => clearInterval(timer)
  }, [value])

  const formatValue = (val: number): string => {
    switch (format) {
      case "percent":
        return `${(val * 100).toFixed(1)}%`
      case "number":
        return val.toLocaleString()
      case "currency":
        return `$${val.toFixed(2)}`
      case "duration":
        return val < 60 ? `${val.toFixed(0)}s` : `${(val / 60).toFixed(1)}m`
      default:
        return val.toString()
    }
  }

  const getTrendIcon = () => {
    if (trend === undefined || trend === null) return null
    if (Math.abs(trend) < 0.001) return <Minus className="h-4 w-4 text-muted-foreground" />
    return trend > 0 ? (
      <TrendingUp className="h-4 w-4 text-foreground" />
    ) : (
      <TrendingDown className="h-4 w-4 text-red-500" />
    )
  }

  const getTrendText = () => {
    if (trend === undefined || trend === null) return null
    const direction = trend > 0 ? "+" : ""
    return (
      <span className={cn("text-xs", trend > 0 ? "text-foreground" : "text-red-500")}>
        {direction}{(trend * 100).toFixed(1)}% {trendWindow}
      </span>
    )
  }

  return (
    <Card 
      className={cn(
        "transition-all hover:shadow-lg hover:border-primary/30 cursor-pointer",
        onClick && "cursor-pointer",
        className
      )}
      onClick={onClick}
    >
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">
          {label}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="flex items-end justify-between">
          <div>
            <div className="text-3xl font-bold font-mono">
              {value !== null ? formatValue(displayValue) : "--"}
            </div>
            <div className="flex items-center gap-2 mt-1">
              {getTrendIcon()}
              {getTrendText()}
            </div>
          </div>
          
          {sparkline && sparkline.length > 0 && (
            <SparklineMini data={sparkline} />
          )}
        </div>
      </CardContent>
    </Card>
  )
}

function SparklineMini({ data }: { data: number[] }) {
  const max = Math.max(...data)
  const min = Math.min(data)
  const range = max - min || 1
  const height = 32
  const width = 60

  const points = data.map((val, i) => {
    const x = (i / (data.length - 1)) * width
    const y = height - ((val - min) / range) * height
    return `${x},${y}`
  }).join(" ")

  return (
    <svg width={width} height={height} className="opacity-50">
      <polyline
        points={points}
        fill="none"
        stroke="hsl(var(--primary))"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}