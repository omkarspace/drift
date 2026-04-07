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
      if (value >= critical) return "text-green-500"
      if (value >= warning) return "text-yellow-500"
      return "text-red-500"
    }

    if (value >= critical) return "text-green-500"
    if (value >= warning) return "text-yellow-500"
    return "text-red-500"
  }

  const getStatusIcon = () => {
    if (value === null) return null
    if (!thresholds) return null

    const { warning, critical } = thresholds
    const isGood = inverse ? value < warning : value >= critical
    const isWarning = inverse ? value >= warning && value < critical : value >= warning && value < critical

    if (isGood) return <CheckCircle2 className="h-4 w-4 text-green-500" aria-label="Good" />
    if (isWarning) return <AlertTriangle className="h-4 w-4 text-yellow-500" aria-label="Warning" />
    return <XCircle className="h-4 w-4 text-red-500" aria-label="Critical" />
  }

  const formatValue = (val: number | null) => {
    if (val === null) return "--"
    return `${(val * 100).toFixed(1)}${unit}`
  }

  return (
    <Card className={isLive ? "relative overflow-hidden" : ""} aria-live={isLive ? "polite" : undefined}>
      {isLive && (
        <div className="absolute top-0 right-0 w-16 h-16">
          <div className="absolute top-2 right-2 w-2 h-2 rounded-full bg-primary animate-pulse" />
        </div>
      )}
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">
          {title}
        </CardTitle>
      </CardHeader>
      <CardContent>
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
            </div>
            {description && (
              <p className="text-xs text-muted-foreground mt-1">{description}</p>
            )}
            <span className="sr-only">{value === null ? "No data" : "Normal"}</span>
          </>
        )}
      </CardContent>
    </Card>
  )
}