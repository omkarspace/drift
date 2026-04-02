"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { cn } from "@/lib/utils"
import { CheckCircle2, AlertTriangle, XCircle, TrendingUp, TrendingDown, Minus } from "lucide-react"
import { DriftIndicator } from "@/components/ui/drift-indicator"

interface MetricCardProps {
  title: string
  value: number | null
  previousValue?: number | null // For trend calculation
  description?: string
  unit?: string
  thresholds?: {
    warning: number
    critical: number
  }
  inverse?: boolean // If true, lower is better
  isLive?: boolean // If true, shows pulse animation for live data
  isLoading?: boolean // If true, shows skeleton loading state
  showIndicator?: boolean // If true, shows pill-shaped indicator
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
      // For inverse metrics (like latency), lower is better
      if (value >= critical) return "text-success"
      if (value >= warning) return "text-warning"
      return "text-danger"
    }

    // For normal metrics, higher is better
    if (value >= critical) return "text-success"
    if (value >= warning) return "text-warning"
    return "text-danger"
  }

  // Get status icon for accessibility (color-blind friendly)
  const getStatusIcon = () => {
    if (value === null) return null
    if (!thresholds) return null

    const { warning, critical } = thresholds
    const isGood = inverse 
      ? value < warning  // For inverse metrics (latency), lower is better
      : value >= critical  // For normal metrics, higher is better
    const isWarning = inverse
      ? value >= warning && value < critical
      : value >= warning && value < critical

    if (isGood) return <CheckCircle2 className="h-4 w-4 text-success" aria-label="Good" />
    if (isWarning) return <AlertTriangle className="h-4 w-4 text-warning" aria-label="Warning" />
    return <XCircle className="h-4 w-4 text-danger" aria-label="Critical" />
  }

  // Get accessible status text
  const getStatusText = () => {
    if (value === null) return "No data"
    if (!thresholds) return "Normal"

    const { warning, critical } = thresholds
    const isGood = inverse 
      ? value < warning
      : value >= critical
    const isWarning = inverse
      ? value >= warning && value < critical
      : value >= warning && value < critical

    if (isGood) return "Good"
    if (isWarning) return "Warning"
    return "Critical"
  }

  // Get trend indicator based on previous value
  const getTrendIndicator = () => {
    if (value === null || previousValue === null || previousValue === undefined) return null
    const diff = value - previousValue
    if (Math.abs(diff) < 0.001) return null // No meaningful change
    
    const isPositiveGood = !inverse
    const isTrendingUp = diff > 0
    
    if (isTrendingUp === isPositiveGood) {
      return <TrendingUp className="h-4 w-4 text-success" aria-label="Trending up" />
    } else {
      return <TrendingDown className="h-4 w-4 text-danger" aria-label="Trending down" />
    }
  }

  const formatValue = (val: number | null) => {
    if (val === null) return "--"
    return `${(val * 100).toFixed(1)}${unit}`
  }

  return (
    <Card className={isLive ? "relative overflow-hidden" : ""} aria-live={isLive ? "polite" : undefined}>
      {isLive && (
        <div className="absolute top-0 right-0 w-16 h-16">
          <div className="absolute top-2 right-2 w-2 h-2 rounded-full bg-primary animate-data-pulse" />
        </div>
      )}
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">
          {title}
        </CardTitle>
      </CardHeader>
      <CardContent>
        {/* Loading skeleton */}
        {isLoading ? (
          <div className="space-y-2">
            <div className="h-9 w-24 bg-muted animate-pulse rounded" />
            <div className="h-3 w-32 bg-muted/50 animate-pulse rounded" />
          </div>
        ) : (
          <>
            <div className="flex items-center gap-2">
              <div 
                className={cn("text-3xl font-bold font-mono", getStatusColor())}
                title={value !== null ? `${(value * 100).toFixed(2)}${unit}` : undefined}
              >
                {formatValue(value)}
              </div>
              {getStatusIcon()}
              {getTrendIndicator()}
            </div>
            {description && (
              <p className="text-xs text-muted-foreground mt-1">{description}</p>
            )}
            {/* Drift Indicator */}
            {showIndicator && value !== null && thresholds && (
              <div className="mt-3">
                <DriftIndicator
                  label=""
                  value={value}
                  threshold={thresholds}
                  inverse={inverse}
                  showValue={false}
                  showIcon={false}
                  size="sm"
                />
              </div>
            )}
            {/* Accessible status text for screen readers */}
            <span className="sr-only">{getStatusText()}</span>
          </>
        )}
      </CardContent>
    </Card>
  )
}
