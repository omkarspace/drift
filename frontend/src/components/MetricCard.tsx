"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { cn } from "@/lib/utils"

interface MetricCardProps {
  title: string
  value: number | null
  description?: string
  unit?: string
  thresholds?: {
    warning: number
    critical: number
  }
  inverse?: boolean // If true, lower is better
  isLive?: boolean // If true, shows pulse animation for live data
}

export function MetricCard({
  title,
  value,
  description,
  unit = "%",
  thresholds,
  inverse = false,
  isLive = false,
}: MetricCardProps) {
  const getStatusColor = () => {
    if (value === null) return "text-muted-foreground"
    if (!thresholds) return "text-foreground"

    const { warning, critical } = thresholds

    if (inverse) {
      // For inverse metrics (like latency), lower is better
      if (value >= critical) return "text-green-500"
      if (value >= warning) return "text-yellow-500"
      return "text-red-500"
    }

    // For normal metrics, higher is better
    if (value >= critical) return "text-green-500"
    if (value >= warning) return "text-yellow-500"
    return "text-red-500"
  }

  const formatValue = (val: number | null) => {
    if (val === null) return "--"
    return `${(val * 100).toFixed(1)}${unit}`
  }

  return (
    <Card className={isLive ? "relative overflow-hidden" : ""}>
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
        <div className={cn("text-3xl font-bold font-mono", getStatusColor())}>
          {formatValue(value)}
        </div>
        {description && (
          <p className="text-xs text-muted-foreground mt-1">{description}</p>
        )}
      </CardContent>
    </Card>
  )
}
