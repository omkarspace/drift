"use client"

import { useState } from "react"
import { 
  Bell, 
  Settings, 
  Trash2, 
  Plus, 
  AlertTriangle, 
  TrendingDown,
  Activity,
  X,
  Check
} from "lucide-react"
import { cn } from "@/lib/utils"

export interface AlertRule {
  id: string
  name: string
  metric: string
  condition: "gt" | "lt" | "eq" | "gte" | "lte"
  threshold: number
  severity: "info" | "warning" | "critical"
  enabled: boolean
  channels: ("slack" | "email" | "webhook")[]
}

// Sample alert rules for demonstration
const sampleAlertRules: AlertRule[] = [
  {
    id: "1",
    name: "High Data Drift",
    metric: "model_data_drift",
    condition: "gt",
    threshold: 0.3,
    severity: "warning",
    enabled: true,
    channels: ["slack", "email"],
  },
  {
    id: "2",
    name: "Critical Data Drift",
    metric: "model_data_drift",
    condition: "gt",
    threshold: 0.6,
    severity: "critical",
    enabled: true,
    channels: ["slack", "email", "webhook"],
  },
  {
    id: "3",
    name: "Low Accuracy",
    metric: "model_accuracy",
    condition: "lt",
    threshold: 0.7,
    severity: "critical",
    enabled: true,
    channels: ["slack", "email"],
  },
  {
    id: "4",
    name: "Low Precision",
    metric: "model_precision",
    condition: "lt",
    threshold: 0.6,
    severity: "warning",
    enabled: false,
    channels: ["slack"],
  },
  {
    id: "5",
    name: "High Latency",
    metric: "model_request_latency_seconds",
    condition: "gt",
    threshold: 1.0,
    severity: "warning",
    enabled: true,
    channels: ["webhook"],
  },
]

interface AlertsConfigProps {
  isOpen: boolean
  onClose: () => void
}

export function AlertsConfig({ isOpen, onClose }: AlertsConfigProps) {
  const [rules, setRules] = useState<AlertRule[]>(sampleAlertRules)
  const [editingRule, setEditingRule] = useState<AlertRule | null>(null)
  const [isAddingNew, setIsAddingNew] = useState(false)

  const toggleRule = (id: string) => {
    setRules(prev => 
      prev.map(r => r.id === id ? { ...r, enabled: !r.enabled } : r)
    )
  }

  const deleteRule = (id: string) => {
    setRules(prev => prev.filter(r => r.id !== id))
  }

  const getSeverityColor = (severity: AlertRule["severity"]) => {
    switch (severity) {
      case "critical":
        return "text-red-500 bg-red-500/10"
      case "warning":
        return "text-yellow-500 bg-yellow-500/10"
      case "info":
        return "text-blue-500 bg-blue-500/10"
    }
  }

  const getConditionLabel = (condition: AlertRule["condition"], threshold: number, metric: string) => {
    const operatorMap: Record<string, string> = {
      gt: ">",
      lt: "<",
      eq: "=",
      gte: ">=",
      lte: "<=",
    }
    return `${metric} ${operatorMap[condition]} ${threshold}`
  }

  const enabledCount = rules.filter(r => r.enabled).length

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-background/80 backdrop-blur-sm" onClick={onClose} />
      
      <div className="relative w-full max-w-2xl max-h-[80vh] bg-card rounded-xl shadow-2xl border overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b">
          <div className="flex items-center gap-3">
            <Bell className="h-5 w-5" />
            <h2 className="text-lg font-semibold">Alert Configuration</h2>
            <span className="text-sm text-muted-foreground">
              ({enabledCount} active)
            </span>
          </div>
          <button
            onClick={onClose}
            aria-label="Close alert configuration"
            className="p-2 min-w-[44px] min-h-[44px] flex items-center justify-center hover:bg-muted rounded-lg transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Rules List */}
        <div className="flex-1 overflow-y-auto p-6">
          <div className="space-y-3">
            {rules.map((rule) => (
              <div
                key={rule.id}
                className={cn(
                  "flex items-center justify-between p-4 rounded-lg border transition-colors",
                  rule.enabled 
                    ? "bg-card" 
                    : "bg-muted/30 opacity-60"
                )}
              >
                <div className="flex items-center gap-4">
                  <button
                    onClick={() => toggleRule(rule.id)}
                    className={cn(
                      "w-5 h-5 rounded border-2 flex items-center justify-center transition-colors",
                      rule.enabled 
                        ? "bg-primary border-primary" 
                        : "border-muted-foreground"
                    )}
                  >
                    {rule.enabled && <Check className="h-3 w-3 text-primary-foreground" />}
                  </button>
                  
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-medium">{rule.name}</span>
                      <span className={cn(
                        "text-xs px-2 py-0.5 rounded-full font-medium",
                        getSeverityColor(rule.severity)
                      )}>
                        {rule.severity}
                      </span>
                    </div>
                    <p className="text-sm text-muted-foreground mt-0.5">
                      {getConditionLabel(rule.condition, rule.threshold, rule.metric)}
                    </p>
                    <div className="flex gap-1 mt-1">
                      {rule.channels.map(channel => (
                        <span 
                          key={channel}
                          className="text-xs text-muted-foreground"
                        >
                          {channel}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setEditingRule(rule)}
                    className="p-2 hover:bg-muted rounded-lg transition-colors"
                  >
                    <Settings className="h-4 w-4 text-muted-foreground" />
                  </button>
                  <button
                    onClick={() => deleteRule(rule.id)}
                    className="p-2 hover:bg-muted rounded-lg transition-colors"
                  >
                    <Trash2 className="h-4 w-4 text-muted-foreground hover:text-destructive" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Add New Rule Button */}
          <button
            onClick={() => setIsAddingNew(true)}
            className={cn(
              "w-full mt-4 p-4 rounded-lg border-2 border-dashed",
              "border-border hover:border-primary/50 hover:bg-muted/30",
              "flex items-center justify-center gap-2 text-muted-foreground",
              "transition-colors"
            )}
          >
            <Plus className="h-4 w-4" />
            <span>Add Alert Rule</span>
          </button>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t bg-muted/30">
          <div className="flex items-center justify-between">
            <p className="text-sm text-muted-foreground">
              Alerts are evaluated every 30 seconds
            </p>
            <button
              onClick={onClose}
              aria-label="Close alert configuration"
              className="px-4 py-3 min-h-[44px] bg-primary text-primary-foreground rounded-lg font-medium hover:bg-primary/90 transition-colors focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 focus:ring-offset-background"
            >
              Done
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
