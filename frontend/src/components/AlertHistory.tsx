"use client"

import { useState, useEffect, useCallback } from "react"
import { 
  Bell, 
  Search, 
  Filter, 
  Clock, 
  CheckCircle, 
  AlertTriangle, 
  XCircle,
  Info,
  ChevronRight,
  Activity,
  TrendingUp,
  BarChart3,
  Eye,
  RefreshCw,
  Download,
  MoreHorizontal,
  Loader2
} from "lucide-react"
import { cn } from "@/lib/utils"
import { api, AlertResponse } from "@/lib/api"

export interface AlertHistoryItem {
  id: string
  type: "warning" | "critical" | "info" | "success"
  title: string
  message: string
  timestamp: Date
  modelId: string
  modelName: string
  metric: string
  value: number
  threshold: number
  acknowledged: boolean
  acknowledgedBy?: string
  acknowledgedAt?: Date
  actionTaken?: string
  driftScore?: number
  topDriftingFeatures?: string[]
  alertname?: string
  driftReportUrl?: string
  remediationOutcome?: string
  status?: string
}

interface AlertHistoryProps {
  className?: string
}

function mapApiAlertToItem(alert: AlertResponse): AlertHistoryItem {
  const severityMap: Record<string, "warning" | "critical" | "info" | "success"> = {
    critical: "critical",
    warning: "warning",
    info: "info",
  }
  return {
    id: String(alert.id),
    type: severityMap[alert.severity] || "warning",
    title: alert.alert_name.replace(/([A-Z])/g, ' $1').trim(),
    message: alert.message,
    timestamp: new Date(alert.fired_at),
    modelId: "default",
    modelName: alert.metric_name?.replace('model_', '').replace('_', ' ') || "Model",
    metric: alert.metric_name || "",
    value: alert.metric_value ?? 0,
    threshold: alert.threshold ?? 0,
    acknowledged: alert.status === "acknowledged" || alert.status === "resolved",
    acknowledgedAt: alert.acknowledged_at ? new Date(alert.acknowledged_at) : undefined,
    actionTaken: alert.status === "resolved" ? "Resolved" : undefined,
    status: alert.status,
    driftScore: alert.metric_value ?? undefined,
    remediationOutcome: alert.status === "resolved" ? "Alert resolved" : undefined,
  }
}

const severityConfig = {
  critical: {
    icon: XCircle,
    color: "text-red-500",
    bgColor: "bg-red-50 dark:bg-red-950",
    borderColor: "border-red-200 dark:border-red-800"
  },
  warning: {
    icon: AlertTriangle,
    color: "text-amber-500",
    bgColor: "bg-amber-50 dark:bg-amber-950",
    borderColor: "border-amber-200 dark:border-amber-800"
  },
  info: {
    icon: Info,
    color: "text-blue-500",
    bgColor: "bg-blue-50 dark:bg-blue-950",
    borderColor: "border-blue-200 dark:border-blue-800"
  },
  success: {
    icon: CheckCircle,
    color: "text-green-500",
    bgColor: "bg-green-50 dark:bg-green-950",
    borderColor: "border-green-200 dark:border-green-800"
  }
}

export function AlertHistory({ className }: AlertHistoryProps) {
  const [alerts, setAlerts] = useState<AlertHistoryItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selectedAlert, setSelectedAlert] = useState<AlertHistoryItem | null>(null)
  const [searchQuery, setSearchQuery] = useState("")
  const [severityFilter, setSeverityFilter] = useState<string>("all")
  const [modelFilter, setModelFilter] = useState<string>("all")
  const [statusFilter, setStatusFilter] = useState<"all" | "acknowledged" | "pending">("all")

  const fetchAlerts = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await api.getAlerts({ limit: 100 })
      setAlerts(data.map(mapApiAlertToItem))
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load alerts")
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchAlerts()
  }, [fetchAlerts])

  const filteredAlerts = alerts.filter(alert => {
    const matchesSearch = alert.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      alert.message.toLowerCase().includes(searchQuery.toLowerCase()) ||
      alert.modelName.toLowerCase().includes(searchQuery.toLowerCase())
    
    const matchesSeverity = severityFilter === "all" || alert.type === severityFilter
    const matchesModel = modelFilter === "all" || alert.modelId === modelFilter
    const matchesStatus = statusFilter === "all" || 
      (statusFilter === "acknowledged" && alert.acknowledged) ||
      (statusFilter === "pending" && !alert.acknowledged)
    
    return matchesSearch && matchesSeverity && matchesModel && matchesStatus
  })

  const uniqueModels = [...new Set(alerts.map(a => ({ id: a.modelId, name: a.modelName })))]

  const acknowledgeAlert = async (alertId: string, action?: string) => {
    try {
      const updated = await api.acknowledgeAlert(Number(alertId))
      setAlerts(prev => prev.map(alert => 
        alert.id === alertId 
          ? { 
              ...alert, 
              acknowledged: true, 
              acknowledgedBy: "current-user", 
              acknowledgedAt: new Date(),
              actionTaken: action,
              status: "acknowledged",
            } 
          : alert
      ))
      if (selectedAlert?.id === alertId) {
        setSelectedAlert(prev => prev ? { ...prev, acknowledged: true } : null)
      }
    } catch (err) {
      console.error("Failed to acknowledge alert:", err)
    }
  }

  const formatTimeAgo = (date: Date) => {
    const seconds = Math.floor((new Date().getTime() - date.getTime()) / 1000)
    if (seconds < 60) return "Just now"
    const minutes = Math.floor(seconds / 60)
    if (minutes < 60) return `${minutes}m ago`
    const hours = Math.floor(minutes / 60)
    if (hours < 24) return `${hours}h ago`
    const days = Math.floor(hours / 24)
    return `${days}d ago`
  }

  const pendingCount = alerts.filter(a => !a.acknowledged).length
  const criticalCount = alerts.filter(a => a.type === "critical" && !a.acknowledged).length

  return (
    <div className={cn("flex h-full gap-4", className)}>
      {/* Alert List Panel */}
      <div className="flex-1 flex flex-col bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
        {/* Header */}
        <div className="p-4 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Bell className="w-5 h-5 text-slate-600 dark:text-slate-400" />
              <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
                Alert History
              </h2>
              {pendingCount > 0 && (
                <span className="px-2 py-0.5 text-xs font-medium bg-amber-100 text-amber-700 dark:bg-amber-900 dark:text-amber-300 rounded-full">
                  {pendingCount} pending
                </span>
              )}
            </div>
            <button className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors">
              <Download className="w-4 h-4 text-slate-500" />
            </button>
          </div>

          {/* Search */}
          <div className="relative mb-3">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search alerts..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>

          {/* Filters */}
          <div className="flex gap-2 flex-wrap">
            <select
              value={severityFilter}
              onChange={(e) => setSeverityFilter(e.target.value)}
              className="px-3 py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="all">All Severity</option>
              <option value="critical">Critical</option>
              <option value="warning">Warning</option>
              <option value="info">Info</option>
              <option value="success">Success</option>
            </select>

            <select
              value={modelFilter}
              onChange={(e) => setModelFilter(e.target.value)}
              className="px-3 py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="all">All Models</option>
              {uniqueModels.map(model => (
                <option key={model.id} value={model.id}>{model.name}</option>
              ))}
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as any)}
              className="px-3 py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="all">All Status</option>
              <option value="pending">Pending</option>
              <option value="acknowledged">Acknowledged</option>
            </select>
          </div>
        </div>

        {/* Alert List */}
        <div className="flex-1 overflow-y-auto">
          {loading ? (
            <div className="flex flex-col items-center justify-center h-full text-slate-500">
              <Loader2 className="w-8 h-8 mb-2 animate-spin" />
              <p>Loading alerts...</p>
            </div>
          ) : error ? (
            <div className="flex flex-col items-center justify-center h-full text-red-500 p-4">
              <XCircle className="w-8 h-8 mb-2" />
              <p className="text-center">{error}</p>
              <button onClick={fetchAlerts} className="mt-2 text-sm text-blue-500 hover:underline">
                Retry
              </button>
            </div>
          ) : filteredAlerts.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-slate-500">
              <Bell className="w-12 h-12 mb-2 opacity-50" />
              <p>No alerts found</p>
            </div>
          ) : (
            <div className="divide-y divide-slate-200 dark:divide-slate-800">
              {filteredAlerts.map((alert) => {
                const config = severityConfig[alert.type]
                const Icon = config.icon

                return (
                  <button
                    key={alert.id}
                    onClick={() => setSelectedAlert(alert)}
                    className={cn(
                      "w-full p-4 text-left hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors",
                      selectedAlert?.id === alert.id && "bg-blue-50 dark:bg-blue-950/50",
                      !alert.acknowledged && "border-l-4 border-l-amber-500"
                    )}
                  >
                    <div className="flex items-start gap-3">
                      <div className={cn("p-2 rounded-lg", config.bgColor)}>
                        <Icon className={cn("w-4 h-4", config.color)} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <h3 className={cn(
                            "font-medium text-sm truncate",
                            alert.acknowledged 
                              ? "text-slate-600 dark:text-slate-400" 
                              : "text-slate-900 dark:text-white"
                          )}>
                            {alert.title}
                          </h3>
                          <span className="text-xs text-slate-400 whitespace-nowrap">
                            {formatTimeAgo(alert.timestamp)}
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 dark:text-slate-400 truncate mb-2">
                          {alert.message}
                        </p>
                        <div className="flex items-center gap-3 text-xs">
                          <span className="text-slate-400">{alert.modelName}</span>
                          {alert.acknowledged && (
                            <span className="flex items-center gap-1 text-green-600 dark:text-green-400">
                              <CheckCircle className="w-3 h-3" />
                              Acknowledged
                            </span>
                          )}
                        </div>
                      </div>
                      <ChevronRight className="w-4 h-4 text-slate-400" />
                    </div>
                  </button>
                )
              })}
            </div>
          )}
        </div>
      </div>

      {/* Alert Detail Panel */}
      {selectedAlert && (
        <div className="w-96 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col">
          {/* Detail Header */}
          <div className={cn("p-4 border-b border-slate-200 dark:border-slate-800", severityConfig[selectedAlert.type].bgColor)}>
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-2">
                {(() => {
                  const Icon = severityConfig[selectedAlert.type].icon
                  return <Icon className={cn("w-5 h-5", severityConfig[selectedAlert.type].color)} />
                })()}
                <span className={cn(
                  "text-xs font-medium px-2 py-0.5 rounded-full",
                  severityConfig[selectedAlert.type].bgColor,
                  severityConfig[selectedAlert.type].color
                )}>
                  {selectedAlert.type.toUpperCase()}
                </span>
              </div>
              <button
                onClick={() => setSelectedAlert(null)}
                className="p-1 hover:bg-slate-200 dark:hover:bg-slate-700 rounded"
              >
                <XCircle className="w-4 h-4 text-slate-500" />
              </button>
            </div>
            <h3 className="font-semibold text-slate-900 dark:text-white mt-2">
              {selectedAlert.title}
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
              {selectedAlert.message}
            </p>
          </div>

          {/* Detail Content */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {/* Time & Model Info */}
            <div className="grid grid-cols-2 gap-3">
              <div className="p-3 bg-slate-50 dark:bg-slate-800 rounded-lg">
                <div className="flex items-center gap-1.5 text-xs text-slate-500 mb-1">
                  <Clock className="w-3 h-3" />
                  Time
                </div>
                <p className="text-sm font-medium text-slate-900 dark:text-white">
                  {formatTimeAgo(selectedAlert.timestamp)}
                </p>
                <p className="text-xs text-slate-400">
                  {selectedAlert.timestamp.toLocaleString()}
                </p>
              </div>
              <div className="p-3 bg-slate-50 dark:bg-slate-800 rounded-lg">
                <div className="flex items-center gap-1.5 text-xs text-slate-500 mb-1">
                  <Activity className="w-3 h-3" />
                  Model
                </div>
                <p className="text-sm font-medium text-slate-900 dark:text-white">
                  {selectedAlert.modelName}
                </p>
              </div>
            </div>

            {/* Metric Details */}
            <div className="p-3 bg-slate-50 dark:bg-slate-800 rounded-lg">
              <div className="flex items-center gap-1.5 text-xs text-slate-500 mb-2">
                <BarChart3 className="w-3 h-3" />
                Metric Details
              </div>
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-slate-500">Metric</span>
                  <span className="font-medium text-slate-900 dark:text-white">{selectedAlert.metric}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-slate-500">Value</span>
                  <span className={cn(
                    "font-medium",
                    selectedAlert.value > selectedAlert.threshold 
                      ? "text-red-600" 
                      : "text-green-600"
                  )}>
                    {selectedAlert.value.toFixed(3)}
                  </span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-slate-500">Threshold</span>
                  <span className="font-medium text-slate-900 dark:text-white">
                    {selectedAlert.threshold.toFixed(3)}
                  </span>
                </div>
                {/* Progress bar showing value vs threshold */}
                <div className="mt-2">
                  <div className="h-2 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                    <div 
                      className={cn(
                        "h-full rounded-full transition-all",
                        selectedAlert.value > selectedAlert.threshold 
                          ? "bg-red-500" 
                          : "bg-green-500"
                      )}
                      style={{ 
                        width: `${Math.min((selectedAlert.value / (selectedAlert.threshold * 1.5)) * 100, 100)}%` 
                      }}
                    />
                  </div>
                  <div className="flex justify-between text-xs text-slate-400 mt-1">
                    <span>0</span>
                    <span>Threshold: {selectedAlert.threshold}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Drift Details (if available) */}
            {selectedAlert.driftScore && selectedAlert.topDriftingFeatures && (
               <div className="p-3 bg-slate-50 dark:bg-slate-800 rounded-lg">
                 <div className="flex items-center gap-1.5 text-xs text-slate-500 mb-2">
                   <TrendingUp className="w-3 h-3" />
                   Drift Analysis
                 </div>
                 <div className="space-y-2">
                   <div className="flex justify-between text-sm">
                     <span className="text-slate-500">Overall Drift</span>
                     <span className="font-medium text-red-600">
                       {(selectedAlert.driftScore * 100).toFixed(1)}%
                     </span>
                   </div>
                   <div>
                     <span className="text-xs text-slate-500">Top Drifting Features</span>
                     <div className="flex flex-wrap gap-1 mt-1">
                       {selectedAlert.topDriftingFeatures.map((feature, idx) => (
                         <span 
                           key={idx}
                           className="px-2 py-0.5 text-xs bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300 rounded"
                         >
                           {feature}
                         </span>
                       ))}
                     </div>
                   </div>
                 </div>
               </div>
             )}
             
             {/* Drift Report Link */}
             {selectedAlert.driftReportUrl && (
               <div className="p-3 bg-slate-50 dark:bg-slate-800 rounded-lg">
                 <div className="flex items-center gap-1.5 text-xs text-slate-500 mb-2">
                   <Eye className="w-3 h-3" />
                   Drift Report
                 </div>
                 <div className="space-y-2">
                   <div className="flex justify-between text-sm">
                     <span className="text-slate-500">Report URL</span>
                     <a 
                       href={selectedAlert.driftReportUrl}
                       target="_blank"
                       rel="noopener noreferrer"
                       className="font-medium text-blue-600 hover:underline"
                     >
                       View Detailed Report
                     </a>
                   </div>
                 </div>
               </div>
             )}
             
             {/* Remediation Outcome */}
             {selectedAlert.remediationOutcome && (
               <div className="p-3 bg-slate-50 dark:bg-slate-800 rounded-lg">
                 <div className="flex items-center gap-1.5 text-xs text-slate-500 mb-2">
                   <Activity className="w-3 h-3" />
                   Remediation Outcome
                 </div>
                 <div className="space-y-2">
                   <p className="text-sm text-slate-500">
                     {selectedAlert.remediationOutcome}
                   </p>
                 </div>
               </div>
             )}

            {/* Acknowledgment Info */}
            {selectedAlert.acknowledged && (
              <div className="p-3 bg-green-50 dark:bg-green-950 rounded-lg">
                <div className="flex items-center gap-1.5 text-xs text-green-600 dark:text-green-400 mb-2">
                  <CheckCircle className="w-3 h-3" />
                  Acknowledged
                </div>
                <div className="space-y-1 text-sm">
                  <p className="text-slate-600 dark:text-slate-300">
                    By: <span className="font-medium">{selectedAlert.acknowledgedBy}</span>
                  </p>
                  {selectedAlert.acknowledgedAt && (
                    <p className="text-slate-500 text-xs">
                      {selectedAlert.acknowledgedAt.toLocaleString()}
                    </p>
                  )}
                  {selectedAlert.actionTaken && (
                    <div className="mt-2 pt-2 border-t border-green-200 dark:border-green-800">
                      <p className="text-xs text-green-600 dark:text-green-400">Action Taken:</p>
                      <p className="text-sm text-slate-900 dark:text-white">
                        {selectedAlert.actionTaken}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Actions Footer */}
          <div className="p-4 border-t border-slate-200 dark:border-slate-800">
            {!selectedAlert.acknowledged ? (
              <div className="space-y-2">
                <button
                  onClick={() => acknowledgeAlert(selectedAlert.id, "Reviewed - no action needed")}
                  className="w-full py-2 px-4 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-lg text-sm font-medium transition-colors"
                >
                  Acknowledge
                </button>
                <button
                  onClick={() => acknowledgeAlert(selectedAlert.id, "Scheduled retraining")}
                  className="w-full py-2 px-4 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium transition-colors flex items-center justify-center gap-2"
                >
                  <RefreshCw className="w-4 h-4" />
                  Schedule Retraining
                </button>
              </div>
            ) : (
              <button className="w-full py-2 px-4 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-lg text-sm font-medium transition-colors flex items-center justify-center gap-2"
              onClick={() => {
                // Navigate to drift report
              }}
              >
                <Eye className="w-4 h-4" />
                View Full Report
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
