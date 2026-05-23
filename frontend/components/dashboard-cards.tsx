"use client"

import { 
  TrendingUp, 
  TrendingDown, 
  AlertTriangle, 
  Activity,
  Brain,
} from "lucide-react"
import { Badge } from "@/components/ui/badge"

interface MetricCardProps {
  title: string
  value: string | number
  subtitle?: string
  trend?: "up" | "down" | "stable"
  trendValue?: string
  icon?: React.ReactNode
}

export function MetricCard({ 
  title, 
  value, 
  subtitle, 
  trend, 
  trendValue,
  icon,
}: MetricCardProps) {
  const TrendIcon = trend === "up" ? TrendingUp : trend === "down" ? TrendingDown : Activity
  
  return (
    <div className="p-4 rounded-xl border bg-card">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-muted-foreground">{title}</p>
          <p className="text-2xl font-bold mt-1">{value}</p>
          {subtitle && (
            <p className="text-xs text-muted-foreground mt-1">{subtitle}</p>
          )}
        </div>
        {icon && (
          <div className="p-2 rounded-lg bg-muted">
            {icon}
          </div>
        )}
      </div>
      {trend && (
        <div className="flex items-center gap-1 mt-2">
          <TrendIcon className={`h-3 w-3 ${
            trend === "up" ? "text-foreground" : trend === "down" ? "text-destructive" : "text-muted-foreground"
          }`} />
          <span className={`text-xs ${
            trend === "up" ? "text-foreground" : trend === "down" ? "text-destructive" : "text-muted-foreground"
          }`}>
            {trendValue}
          </span>
        </div>
      )}
    </div>
  )
}

interface DriftChartProps {
  data: Array<{ date: string; score: number }>
  threshold?: number
}

export function DriftChart({ data, threshold = 0.3 }: DriftChartProps) {
  return (
    <div className="p-4 rounded-xl border bg-card">
      <h3 className="font-semibold mb-4 flex items-center gap-2">
        <TrendingUp className="h-4 w-4 text-muted-foreground" />
        Drift Score Over Time
      </h3>
      
      <div className="h-32 flex items-end gap-2">
        {data.map((d, i) => (
          <div key={i} className="flex-1 flex flex-col items-center gap-1">
            <div 
              className={`w-full rounded-t ${
                d.score > threshold ? "bg-destructive" : 
                d.score > threshold * 0.6 ? "bg-muted-foreground" : 
                "bg-primary"
              }`}
              style={{ height: `${d.score * 100}%` }}
            />
            <span className="text-xs text-muted-foreground">
              {new Date(d.date).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
            </span>
          </div>
        ))}
      </div>
      
      {threshold && (
        <div className="mt-2 pt-2 border-t flex items-center gap-2">
          <div className="w-3 h-0.5 bg-destructive" />
          <span className="text-xs text-muted-foreground">Threshold ({threshold})</span>
        </div>
      )}
    </div>
  )
}

interface AlertListProps {
  alerts: Array<{
    id: string
    type: string
    message: string
    severity: "info" | "warning" | "critical"
    created_at: string
    model_name?: string
  }>
}

export function AlertList({ alerts }: AlertListProps) {
  return (
    <div className="p-4 rounded-xl border bg-card">
      <h3 className="font-semibold mb-4 flex items-center gap-2">
        <AlertTriangle className="h-4 w-4 text-muted-foreground" />
        Recent Alerts
      </h3>
      
      <div className="space-y-2">
        {alerts.map((alert) => (
          <div 
            key={alert.id}
            className="p-3 rounded-lg bg-muted/50 flex items-start gap-3"
          >
            <Badge variant={alert.severity === "critical" ? "destructive" : "secondary"} className="text-xs">
              {alert.severity}
            </Badge>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate">{alert.message}</p>
              {alert.model_name && (
                <p className="text-xs text-muted-foreground">{alert.model_name}</p>
              )}
            </div>
            <span className="text-xs text-muted-foreground">
              {new Date(alert.created_at).toLocaleTimeString()}
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}

interface ModelStatusListProps {
  models: Array<{
    id: string
    name: string
    status: "active" | "drift" | "inactive"
    drift_score?: number
    type: string
  }>
}

export function ModelStatusList({ models }: ModelStatusListProps) {
  return (
    <div className="p-4 rounded-xl border bg-card">
      <h3 className="font-semibold mb-4 flex items-center gap-2">
        <Brain className="h-4 w-4 text-muted-foreground" />
        Models
      </h3>
      
      <div className="space-y-2">
        {models.map((model) => (
          <div 
            key={model.id}
            className="p-3 rounded-lg bg-muted/50 flex items-center justify-between"
          >
            <div>
              <p className="text-sm font-medium">{model.name}</p>
              <p className="text-xs text-muted-foreground">{model.type}</p>
            </div>
            <div className="flex items-center gap-2">
              {model.drift_score !== undefined && (
                <span className="text-xs font-mono text-muted-foreground">
                  {model.drift_score.toFixed(2)}
                </span>
              )}
              <Badge variant={model.status === "drift" ? "destructive" : model.status === "active" ? "default" : "secondary"}>
                {model.status}
              </Badge>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}