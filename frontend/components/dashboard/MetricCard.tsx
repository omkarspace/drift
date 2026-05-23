"use client"

import { cn } from "@/lib/utils"
import { CheckCircle2, AlertTriangle, XCircle, TrendingUp, TrendingDown } from "lucide-react"
import { useEffect, useState, useRef } from "react"

interface MetricCardProps {
  title: string
  value: number | null
  previousValue?: number | null
  description?: string
  unit?: string
  thresholds?: {
    warning: number
    critical: number
  }
  inverse?: boolean
  isLive?: boolean
  isLoading?: boolean
  showIndicator?: boolean
  icon?: React.ReactNode
}

function AnimatedValue({ value, unit }: { value: string; unit: string }) {
  const [displayed, setDisplayed] = useState(value)
  const prevRef = useRef(value)

  useEffect(() => {
    if (value !== prevRef.current) {
      prevRef.current = value
      setDisplayed(value)
    }
  }, [value])

  return (
    <span className="tabular-nums">
      {displayed}
      <span className="text-lg font-semibold text-muted-foreground ml-0.5">{unit}</span>
    </span>
  )
}

export function MetricCard({
  title,
  value,
  previousValue,
  description,
  unit = "%",
  thresholds,
  inverse = false,
  isLive = false,
  isLoading = false,
  showIndicator = true,
  icon,
}: MetricCardProps) {
  const getStatus = () => {
    if (value === null || !thresholds) return "neutral"
    const { warning, critical } = thresholds
    if (inverse) {
      if (value >= critical) return "good"
      if (value >= warning) return "warning"
      return "critical"
    }
    if (value >= critical) return "good"
    if (value >= warning) return "warning"
    return "critical"
  }

  const status = getStatus()

  const statusConfig = {
    good: {
      color: "text-foreground",
      bg: "bg-secondary",
      border: "border-border",
      icon: <CheckCircle2 className="h-3.5 w-3.5" />,
      label: "Reflected",
    },
    warning: {
      color: "text-foreground",
      bg: "bg-secondary",
      border: "border-border",
      icon: <AlertTriangle className="h-3.5 w-3.5" />,
      label: "Distorted",
    },
    critical: {
      color: "text-destructive",
      bg: "bg-destructive/10",
      border: "border-destructive/20",
      icon: <XCircle className="h-3.5 w-3.5 text-destructive" />,
      label: "Obscured",
    },
    neutral: {
      color: "text-foreground",
      bg: "bg-secondary",
      border: "border-border",
      icon: null,
      label: "Latent",
    },
  }

  const config = statusConfig[status]

  const formatValue = (val: number | null) => {
    if (val === null) return "--"
    return `${(val * 100).toFixed(1)}`
  }

  const trend = previousValue !== null && previousValue !== undefined && value !== null
    ? value - previousValue
    : null

  const barPercent = value !== null ? Math.min(value * 100, 100) : 0

  return (
    <div className={cn(
      "relative overflow-hidden rounded-xl border bg-card p-5 transition-colors",
      config.border
    )}>
      {/* Live indicator */}
      {isLive && (
        <div className="absolute top-3 right-3">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary opacity-75" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-primary" />
          </span>
        </div>
      )}

      {isLoading ? (
        <div className="space-y-4">
          <div className="h-4 w-20 bg-muted animate-pulse rounded-md" />
          <div className="h-9 w-28 bg-muted animate-pulse rounded-lg" />
          <div className="h-1.5 w-full bg-muted animate-pulse rounded-full" />
        </div>
      ) : (
        <div className="relative">
          {/* Header */}
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              {icon && <div className="text-muted-foreground">{icon}</div>}
              <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                {title}
              </span>
            </div>
            {showIndicator && (
              <div className={cn("flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-medium", config.bg)}>
                {config.icon}
                <span>{config.label}</span>
              </div>
            )}
          </div>

          {/* Value */}
          <div className="flex items-baseline gap-2">
            <div className={cn("text-3xl font-bold tracking-tight leading-none", config.color)}>
              <AnimatedValue value={formatValue(value)} unit={unit} />
            </div>
            {trend !== null && (
              <div className={cn(
                "flex items-center gap-0.5 text-xs font-medium",
                trend >= 0 ? "text-foreground" : "text-destructive"
              )}>
                {trend >= 0 ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
                {Math.abs(trend * 100).toFixed(1)}%
              </div>
            )}
          </div>

          {/* Description */}
          {description && (
            <p className="text-xs text-muted-foreground mt-1.5 leading-relaxed">{description}</p>
          )}

          {/* Mini progress bar */}
          <div className="mt-4 h-1 w-full rounded-full bg-muted overflow-hidden">
            <div
              className={cn(
                "h-full rounded-full transition-all duration-1000 ease-out",
                status === "critical" ? "bg-destructive" : "bg-primary"
              )}
              style={{ width: `${barPercent}%` }}
            />
          </div>
        </div>
      )}
    </div>
  )
}