"use client"

import { useEffect, useState } from "react"
import { 
  AlertCircle, 
  AlertTriangle, 
  CheckCircle2, 
  Clock, 
  Database,
  Search,
  Copy,
  Terminal,
  ChevronDown,
  ChevronRight,
  X
} from "lucide-react"
import { cn } from "@/lib/utils"
import { api, AlertResponse } from "@/lib/api"

export interface AlertDetails {
  alertname: string
  state: "firing" | "pending" | "resolved"
  severity: "critical" | "warning" | "info"
  labels: Record<string, string>
  annotations: Record<string, string>
  startsAt: string
  endsAt?: string
  generatorURL?: string
  fingerprint?: string
}

export interface PrometheusAlertRule {
  name: string
  expr: string
  duration: number
  labels: Record<string, string>
  annotations: Record<string, string>
  alerts?: AlertDetails[]
  health: string
  lastError?: string
  lastEvaluation?: string
  evaluationTime?: number
}

function mapAlertResponseToDetails(alert: AlertResponse): AlertDetails {
  const severityMap: Record<string, "critical" | "warning" | "info"> = {
    critical: "critical",
    warning: "warning",
    info: "info",
  }
  const stateMap: Record<string, "firing" | "pending" | "resolved"> = {
    firing: "firing",
    acknowledged: "firing",
    resolved: "resolved",
  }
  return {
    alertname: alert.alert_name,
    state: stateMap[alert.status] || "firing",
    severity: severityMap[alert.severity] || "warning",
    labels: {
      model_id: "model",
      metric: alert.metric_name || "",
    },
    annotations: {
      summary: alert.alert_name.replace(/([A-Z])/g, ' $1').trim(),
      description: alert.message,
    },
    startsAt: alert.fired_at,
    endsAt: alert.resolved_at || undefined,
    generatorURL: alert.metric_name
      ? `http://prometheus/graph?g0.expr=${alert.metric_name}`
      : undefined,
    fingerprint: String(alert.id),
  }
}

interface AlertDrillDownProps {
  className?: string
  alertname?: string
}

export function AlertDrillDown({ className, alertname }: AlertDrillDownProps) {
  const [alerts, setAlerts] = useState<AlertDetails[]>([])
  const [selectedAlert, setSelectedAlert] = useState<AlertDetails | null>(null)
  const [loading, setLoading] = useState(false)
  const [showQuery, setShowQuery] = useState(false)
  const [activeTab, setActiveTab] = useState<"overview" | "query" | "samples">("overview")
  const [queryResults, setQueryResults] = useState<Array<{metric: string, value: [number, string], labels: Record<string, string>}>>([])

  useEffect(() => {
    async function fetchAlerts() {
      setLoading(true)
      try {
        const data = await api.getAlerts({ limit: 50 })
        const mapped = data.map(mapAlertResponseToDetails)
        setAlerts(mapped)
        
        if (alertname) {
          const found = mapped.find(a => a.alertname === alertname)
          if (found) setSelectedAlert(found)
        }
      } catch (error) {
        console.error("Failed to fetch alerts:", error)
      } finally {
        setLoading(false)
      }
    }
    fetchAlerts()
  }, [alertname])

  // Lightweight loading skeleton for large initial load
  if (loading) {
    return (
      <div className={cn("space-y-4", className)}>
        <div className="h-6 w-3/4 bg-muted/20 rounded" />
        <div className="h-40 bg-muted/20 rounded" />
      </div>
    )
  }

  useEffect(() => {
    if (selectedAlert?.generatorURL) {
      // Clear previous results when alert changes
      setQueryResults([])
    }
  }, [selectedAlert])

  // Extract PromQL from alert generator URL
  const extractPromQL = (url?: string): string => {
    if (!url) return ""
    try {
      const urlObj = new URL(url)
      return urlObj.searchParams.get("g0.expr") || urlObj.searchParams.get("expr") || ""
    } catch {
      return ""
    }
  }

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case "critical": return "text-red-500 bg-red-50 border-red-200"
      case "warning": return "text-yellow-600 bg-yellow-50 border-yellow-200"
      default: return "text-blue-500 bg-blue-50 border-blue-200"
    }
  }

  const getStateIcon = (state: string) => {
    switch (state) {
      case "firing": return <AlertCircle className="w-4 h-4 text-red-500" />
      case "pending": return <AlertTriangle className="w-4 h-4 text-yellow-500" />
      default: return <CheckCircle2 className="w-4 h-4 text-green-500" />
    }
  }

  const formatTimestamp = (ts: string) => {
    const date = new Date(ts)
    const now = new Date()
    const diff = now.getTime() - date.getTime()
    const minutes = Math.floor(diff / 60000)
    const hours = Math.floor(minutes / 60)
    
    if (minutes < 60) return `${minutes}m ago`
    if (hours < 24) return `${hours}h ago`
    return date.toLocaleDateString()
  }

  const promql = selectedAlert ? extractPromQL(selectedAlert.generatorURL) : ""

  return (
    <div className={cn("space-y-4", className)}>
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Search className="w-5 h-5" />
          <h2 className="text-lg font-semibold">Alert Drill-Down</h2>
        </div>
      </div>

      {/* Alert List */}
      <div className="space-y-2">
        <h3 className="text-sm font-medium text-muted-foreground">Active Alerts</h3>
        {alerts.map((alert, idx) => (
          <div
            key={idx}
            onClick={() => setSelectedAlert(alert)}
            className={cn(
              "p-3 rounded-lg border cursor-pointer transition-colors",
              selectedAlert?.alertname === alert.alertname
                ? "border-primary bg-primary/5"
                : "hover:bg-muted/50"
            )}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                {getStateIcon(alert.state)}
                <span className="font-medium">{alert.alertname}</span>
              </div>
              <span className={cn(
                "text-xs px-2 py-1 rounded-full",
                getSeverityColor(alert.severity)
              )}>
                {alert.severity}
              </span>
            </div>
            <div className="mt-1 text-sm text-muted-foreground flex items-center gap-2">
              <Clock className="w-3 h-3" />
              {formatTimestamp(alert.startsAt)}
            </div>
          </div>
        ))}
      </div>

      {/* Selected Alert Details */}
      {selectedAlert && (
        <div className="border rounded-lg overflow-hidden">
          {/* Tabs */}
          <div className="flex border-b" role="tablist">
            <button
              onClick={() => setActiveTab("overview")}
              role="tab"
              aria-selected={activeTab === "overview"}
              className={cn(
                "px-4 py-3 min-h-[44px] text-sm font-medium",
                activeTab === "overview" 
                  ? "border-b-2 border-primary text-primary" 
                  : "text-muted-foreground hover:bg-muted"
              )}
            >
              Overview
            </button>
            <button
              onClick={() => setActiveTab("query")}
              role="tab"
              aria-selected={activeTab === "query"}
              className={cn(
                "px-4 py-3 min-h-[44px] text-sm font-medium flex items-center gap-1",
                activeTab === "query" 
                  ? "border-b-2 border-primary text-primary" 
                  : "text-muted-foreground hover:bg-muted"
              )}
            >
              <Terminal className="w-3 h-3" />
              PromQL Query
            </button>
            <button
              onClick={() => setActiveTab("samples")}
              role="tab"
              aria-selected={activeTab === "samples"}
              className={cn(
                "px-4 py-3 min-h-[44px] text-sm font-medium",
                activeTab === "samples" 
                  ? "border-b-2 border-primary text-primary" 
                  : "text-muted-foreground hover:bg-muted"
              )}
            >
              Recent Samples
            </button>
          </div>

          {/* Tab Content */}
          <div className="p-4">
            {activeTab === "overview" && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm text-muted-foreground">Alert Name</label>
                    <p className="font-medium">{selectedAlert.alertname}</p>
                  </div>
                  <div>
                    <label className="text-sm text-muted-foreground">State</label>
                    <p className="font-medium flex items-center gap-1">
                      {getStateIcon(selectedAlert.state)}
                      {selectedAlert.state}
                    </p>
                  </div>
                  <div>
                    <label className="text-sm text-muted-foreground">Severity</label>
                    <p className="font-medium capitalize">{selectedAlert.severity}</p>
                  </div>
                  <div>
                    <label className="text-sm text-muted-foreground">Duration</label>
                    <p className="font-medium">{formatTimestamp(selectedAlert.startsAt)}</p>
                  </div>
                </div>

                <div>
                  <label className="text-sm text-muted-foreground">Description</label>
                  <p className="text-sm mt-1">{selectedAlert.annotations.description}</p>
                </div>

                {Object.keys(selectedAlert.labels).length > 0 && (
                  <div>
                    <label className="text-sm text-muted-foreground">Labels</label>
                    <div className="flex flex-wrap gap-2 mt-1">
                      {Object.entries(selectedAlert.labels).map(([key, value]) => (
                        <span 
                          key={key}
                          className="text-xs px-2 py-1 bg-muted rounded"
                        >
                          {key}={value}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {activeTab === "query" && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <label className="text-sm text-muted-foreground">PromQL Query</label>
                  <button
                    onClick={() => {
                      navigator.clipboard.writeText(promql)
                    }}
                    className="text-xs flex items-center gap-1 text-muted-foreground hover:text-foreground"
                  >
                    <Copy className="w-3 h-3" />
                    Copy
                  </button>
                </div>
                <div className="bg-muted p-3 rounded-lg font-mono text-sm overflow-x-auto">
                  <code className="text-primary">{promql}</code>
                </div>

                {selectedAlert.generatorURL && (
                  <a
                    href={selectedAlert.generatorURL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm text-blue-500 hover:underline flex items-center gap-1"
                  >
                    Open in Prometheus
                    <ChevronRight className="w-3 h-3" />
                  </a>
                )}
              </div>
            )}

            {activeTab === "samples" && (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-sm text-muted-foreground">Recent Samples</label>
                  <Database className="w-4 h-4 text-muted-foreground" />
                </div>
                <div className="space-y-1">
                  {queryResults.map((result, idx) => {
                    const timestamp = Number(result.value[0]) * 1000
                    return (
                    <div 
                      key={idx}
                      className="flex items-center justify-between p-2 bg-muted/50 rounded text-sm font-mono"
                    >
                      <span className="text-muted-foreground">
                        {new Date(timestamp).toLocaleTimeString()}
                      </span>
                      <span className="text-primary font-medium">
                        {result.value[1]}
                      </span>
                    </div>
                    )
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {!selectedAlert && alerts.length > 0 && (
        <div className="text-center py-8 text-muted-foreground">
          Select an alert to see details
        </div>
      )}
    </div>
  )
}

// Component for embedding in dashboard
export function AlertSummaryCard({ className }: { className?: string }) {
  const [firingCount, setFiringCount] = useState(0)
  const [criticalCount, setCriticalCount] = useState(0)
  const [warningCount, setWarningCount] = useState(0)

  useEffect(() => {
    async function fetchCounts() {
      try {
        const data = await api.getAlerts({ status: "firing", limit: 100 })
        setFiringCount(data.length)
        setCriticalCount(data.filter(a => a.severity === "critical").length)
        setWarningCount(data.filter(a => a.severity === "warning").length)
      } catch {
        // Keep counts at 0 on error
      }
    }
    fetchCounts()
  }, [])

  return (
    <div className={cn("grid grid-cols-3 gap-4", className)}>
      <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
        <div className="flex items-center gap-2">
          <AlertCircle className="w-5 h-5 text-red-500" />
          <span className="text-2xl font-bold text-red-700">{criticalCount}</span>
        </div>
        <p className="text-sm text-red-600">Critical</p>
      </div>
      <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
        <div className="flex items-center gap-2">
          <AlertTriangle className="w-5 h-5 text-yellow-600" />
          <span className="text-2xl font-bold text-yellow-700">{warningCount}</span>
        </div>
        <p className="text-sm text-yellow-600">Warning</p>
      </div>
      <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
        <div className="flex items-center gap-2">
          <Clock className="w-5 h-5 text-blue-500" />
          <span className="text-2xl font-bold text-blue-700">{firingCount}</span>
        </div>
        <p className="text-sm text-blue-600">Total Firing</p>
      </div>
    </div>
  )
}
