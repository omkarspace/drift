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
  accentColor?: string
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
      <span className="text-lg font-semibold text-muted-foreground/50 ml-0.5">{unit}</span>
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
  accentColor,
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
      color: "text-emerald-500 dark:text-emerald-400",
      bg: "bg-emerald-500/10",
      border: "border-emerald-500/20 hover:border-emerald-500/40",
      glow: "from-emerald-500/10",
      icon: <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />,
      label: "Reflected",
    },
    warning: {
      color: "text-amber-500 dark:text-amber-400",
      bg: "bg-amber-500/10",
      border: "border-amber-500/20 hover:border-amber-500/40",
      glow: "from-amber-500/10",
      icon: <AlertTriangle className="h-3.5 w-3.5 text-amber-500" />,
      label: "Distorted",
    },
    critical: {
      color: "text-rose-500 dark:text-rose-400",
      bg: "bg-rose-500/10",
      border: "border-rose-500/20 hover:border-rose-500/40",
      glow: "from-rose-500/10",
      icon: <XCircle className="h-3.5 w-3.5 text-rose-500" />,
      label: "Obscured",
    },
    neutral: {
      color: "text-foreground",
      bg: "bg-muted/10",
      border: "border-border/30 hover:border-border/60",
      glow: "from-primary/5",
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

  // Mini sparkline bar (visual weight indicator)
  const barPercent = value !== null ? Math.min(value * 100, 100) : 0

  return (
    <div className={cn(
      "group relative overflow-hidden rounded-2xl border bg-card/40 backdrop-blur-xl p-5 transition-all duration-500 hover:-translate-y-1 shadow-sm hover:shadow-premium glass-strong",
      config.border
    )}>
      {/* Subtle top accent glow */}
      <div className={cn("absolute -top-12 left-1/2 -translate-x-1/2 h-24 w-24 rounded-full blur-[60px] opacity-0 group-hover:opacity-100 transition-opacity duration-500", config.glow)} />

      {/* Live indicator */}
      {isLive && (
        <div className="absolute top-3 right-3">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
          </span>
        </div>
      )}

      {isLoading ? (
        <div className="space-y-4">
          <div className="h-4 w-20 bg-muted/20 animate-pulse rounded-md" />
          <div className="h-9 w-28 bg-muted/15 animate-pulse rounded-lg" />
          <div className="h-1.5 w-full bg-muted/10 animate-pulse rounded-full" />
        </div>
      ) : (
        <div className="relative">
          {/* Header */}
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              {icon && <div className="text-primary/60 group-hover:text-primary transition-colors">{icon}</div>}
              <span className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground/50">
                {title}
              </span>
            </div>
            {showIndicator && (
              <div className={cn("flex items-center gap-1 rounded-full px-2 py-0.5 text-[9px] font-black uppercase tracking-tighter border border-current/10", config.bg)}>
                {config.icon}
                <span className={config.color}>{config.label}</span>
              </div>
            )}
          </div>

          {/* Value */}
          <div className="flex items-baseline gap-2">
            <div className={cn("text-3xl font-black tracking-tight leading-none", config.color)}>
              <AnimatedValue value={formatValue(value)} unit={unit} />
            </div>
            {trend !== null && (
              <div className={cn(
                "flex items-center gap-0.5 text-[10px] font-bold",
                trend >= 0 ? "text-emerald-500" : "text-rose-500"
              )}>
                {trend >= 0 ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
                {Math.abs(trend * 100).toFixed(1)}%
              </div>
            )}
          </div>

          {/* Description */}
          {description && (
            <p className="text-[11px] text-muted-foreground/50 mt-1.5 leading-relaxed">{description}</p>
          )}

          {/* Mini progress bar */}
          <div className="mt-4 h-1 w-full rounded-full bg-muted/15 overflow-hidden">
            <div
              className={cn(
                "h-full rounded-full transition-all duration-1000 ease-out",
                status === "good" ? "bg-emerald-500/40" :
                status === "warning" ? "bg-amber-500/40" :
                status === "critical" ? "bg-rose-500/40" :
                "bg-primary/30"
              )}
              style={{ width: `${barPercent}%` }}
            />
          </div>
        </div>
      )}
    </div>
  )
}