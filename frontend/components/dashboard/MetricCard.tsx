"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { cn } from "@/lib/utils"
import { CheckCircle2, AlertTriangle, XCircle, TrendingUp, TrendingDown, Minus } from "lucide-react"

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
}: MetricCardProps) {
  const getStatusColor = () => {
    if (value === null) return "text-muted-foreground"
    if (!thresholds) return "text-foreground"

    const { warning, critical } = thresholds

    if (inverse) {
      if (value >= critical) return "text-emerald-500 dark:text-emerald-400"
      if (value >= warning) return "text-amber-500 dark:text-amber-400"
      return "text-rose-500 dark:text-rose-400"
    }

    if (value >= critical) return "text-emerald-500 dark:text-emerald-400"
    if (value >= warning) return "text-amber-500 dark:text-amber-400"
    return "text-rose-500 dark:text-rose-400"
  }

  const getStatusIcon = () => {
    if (value === null) return null
    if (!thresholds) return null

    const { warning, critical } = thresholds
    const isGood = inverse ? value >= critical : value >= critical
    const isWarning = inverse ? (value < critical && value >= warning) : (value < critical && value >= warning)

    if (isGood) return <CheckCircle2 className="h-4 w-4 text-emerald-500" />
    if (isWarning) return <AlertTriangle className="h-4 w-4 text-amber-500" />
    return <XCircle className="h-4 w-4 text-rose-500" />
  }

  const formatValue = (val: number | null) => {
    if (val === null) return "--"
    return `${(val * 100).toFixed(1)}${unit}`
  }

  return (
    <Card className={cn(
      "premium-card glass-strong hover:border-primary/30 transition-all duration-300",
      isLive ? "relative overflow-hidden" : ""
    )} aria-live={isLive ? "polite" : undefined}>
      {isLive && (
        <div className="absolute top-0 right-0 w-16 h-16">
          <div className="absolute top-2 right-2 w-2 h-2 rounded-full bg-primary animate-pulse" />
        </div>
      )}
      <CardHeader className="pb-2">
        <CardTitle className="text-xs font-semibold uppercase tracking-wider text-muted-foreground/70">
          {title}
        </CardTitle>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="space-y-3">
            <div className="h-10 w-24 bg-muted/30 animate-pulse rounded-lg" />
            <div className="h-3 w-32 bg-muted/20 animate-pulse rounded-md" />
          </div>
        ) : (
          <div className="animate-scale-in">
            <div className="flex items-end gap-2">
              <div 
                className={cn("text-4xl font-bold tracking-tight", getStatusColor())}
                title={value !== null ? `${(value * 100).toFixed(2)}${unit}` : undefined}
              >
                {formatValue(value)}
              </div>
              <div className="mb-1.5 opacity-60">
                {getStatusIcon()}
              </div>
            </div>
            {description && (
              <p className="text-sm text-muted-foreground/80 mt-2 leading-relaxed">{description}</p>
            )}
            <span className="sr-only">{value === null ? "No data" : "Normal"}</span>
          </div>
        )}
      </CardContent>
    </Card>
  )
}