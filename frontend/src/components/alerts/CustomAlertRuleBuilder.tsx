"use client"

import { useState } from "react"
import { 
  Plus,
  Check,
  X,
  AlertTriangle,
  TrendingUp,
  TrendingDown,
  BarChart3,
  Activity,
  Gauge,
  Settings,
  Save,
  Menu,
  ChevronDown,
  ChevronRight,
  Loader2
} from "lucide-react"
import { cn } from "@/lib/utils"
import { api } from "@/lib/api"

// Define available metrics with labels and units
const AVAILABLE_METRICS = [
  { id: "model_data_drift", label: "Data Drift Score", unit: "", category: "Drift" },
  { id: "model_prediction_drift", label: "Prediction Drift Score", unit: "", category: "Drift" },
  { id: "model_accuracy", label: "Model Accuracy", unit: "", category: "Performance" },
  { id: "model_precision", label: "Model Precision", unit: "", category: "Performance" },
  { id: "model_recall", label: "Model Recall", unit: "", category: "Performance" },
  { id: "model_f1", label: "F1 Score", unit: "", category: "Performance" },
  { id: "model_missing_values_ratio", label: "Missing Values Ratio", unit: "", category: "Data Quality" },
  { id: "model_request_latency_seconds", label: "Request Latency", unit: "seconds", category: "API Performance" },
  { id: "model_requests_total", label: "Request Count", unit: "count", category: "API Performance" },
  { id: "model_cpu_usage", label: "CPU Usage", unit: "percent", category: "System" },
  { id: "model_memory_usage", label: "Memory Usage", unit: "percent", category: "System" }
]

// Define available conditions
const AVAILABLE_CONDITIONS = [
  { id: "gt", label: "Greater Than (>)", operator: ">" },
  { id: "lt", label: "Less Than (<)", operator: "<" },
  { id: "gte", label: "Greater Than or Equal (>=)", operator: ">=" },
  { id: "lte", label: "Less Than or Equal (<=)", operator: "<=" },
  { id: "eq", label: "Equal (=)", operator: "=" }
]

// Define severity levels
const SEVERITY_LEVELS = [
  { id: "info", label: "Info", color: "text-blue-500", bgColor: "bg-blue-50" },
  { id: "warning", label: "Warning", color: "text-amber-500", bgColor: "bg-amber-50" },
  { id: "critical", label: "Critical", color: "text-red-500", bgColor: "bg-red-50" }
]

// Define notification channels
const NOTIFICATION_CHANNELS = [
  { id: "slack", label: "Slack", icon: "Slack" },
  { id: "email", label: "Email", icon: "Mail" },
  { id: "webhook", label: "Webhook", icon: "Webhook" }
]

export interface CustomAlertRule {
  id: string
  name: string
  description: string
  metricId: string
  condition: "gt" | "lt" | "gte" | "lte" | "eq"
  threshold: number
  severity: "info" | "warning" | "critical"
  enabled: boolean
  channels: ("slack" | "email" | "webhook")[]
  // Visual builder specific fields
  metricLabel: string
  metricUnit: string
  conditionLabel: string
  conditionOperator: string
}

interface CustomAlertRuleBuilderProps {
  isOpen: boolean
  onClose: () => void
  onSave?: (rule: CustomAlertRule) => void
}

export function CustomAlertRuleBuilder({ isOpen, onClose, onSave }: CustomAlertRuleBuilderProps) {
  const [formState, setFormState] = useState<CustomAlertRule>({
    id: `rule-${Date.now()}`,
    name: "",
    description: "",
    metricId: AVAILABLE_METRICS[0].id,
    condition: "gt",
    threshold: 0,
    severity: "warning",
    enabled: true,
    channels: [],
    metricLabel: AVAILABLE_METRICS[0].label,
    metricUnit: AVAILABLE_METRICS[0].unit,
    conditionLabel: AVAILABLE_CONDITIONS[0].label,
    conditionOperator: AVAILABLE_CONDITIONS[0].operator
  })

  const [selectedMetric, setSelectedMetric] = useState(AVAILABLE_METRICS[0])
  const [selectedCondition, setSelectedCondition] = useState(AVAILABLE_CONDITIONS[0])
  const [selectedSeverity, setSelectedSeverity] = useState(SEVERITY_LEVELS[1]) // Default to warning
  const [selectedChannels, setSelectedChannels] = useState<string[]>([])
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)

   // Update form state when selections change
   const handleMetricChange = (metric: typeof AVAILABLE_METRICS[number]) => {
     setSelectedMetric(metric)
     setFormState(prev => ({
       ...prev,
       metricId: metric.id,
       metricLabel: metric.label,
       metricUnit: metric.unit
     } as CustomAlertRule))
   }

   const handleConditionChange = (condition: typeof AVAILABLE_CONDITIONS[number]) => {
     setSelectedCondition(condition)
     setFormState(prev => ({
       ...prev,
       condition: condition.id,
       conditionLabel: condition.label,
       conditionOperator: condition.operator
     } as CustomAlertRule))
   }

   const handleSeverityChange = (severity: typeof SEVERITY_LEVELS[number]) => {
     setSelectedSeverity(severity)
     setFormState(prev => ({
       ...prev,
       severity: severity.id
     } as CustomAlertRule))
   }

   const handleChannelToggle = (channelId: string) => {
     setSelectedChannels(prev => {
       const next = prev.includes(channelId)
         ? prev.filter(id => id !== channelId)
         : [...prev, channelId]
       setFormState(p => ({
         ...p,
         channels: next as ("slack" | "email" | "webhook")[]
       } as CustomAlertRule))
       return next
     })
   }

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target
    setFormState(prev => ({
      ...prev,
      [name]: value
    }))
  }

  const handleNumberChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target
    const numValue = parseFloat(value) || 0
    setFormState(prev => ({
      ...prev,
      [name]: numValue
    }))
  }

  const handleSave = async () => {
    // Validate form
    if (!formState.name.trim()) {
      setSaveError("Please enter a rule name")
      return
    }
    
    if (isNaN(formState.threshold)) {
      setSaveError("Please enter a valid threshold value")
      return
    }
    
    if (formState.channels.length === 0) {
      setSaveError("Please select at least one notification channel")
      return
    }

    setSaving(true)
    setSaveError(null)
    
    try {
      const conditionMap: Record<string, string> = {
        gt: ">", lt: "<", gte: ">=", lte: "<=", eq: "="
      }
      
      await api.createAlertRule({
        name: formState.name,
        description: formState.description || undefined,
        metric_name: formState.metricId,
        condition: conditionMap[formState.condition] || formState.condition,
        threshold: formState.threshold,
        severity: formState.severity,
        channels: formState.channels.join(","),
      })
      
      if (onSave) {
        onSave(formState)
      }
      onClose()
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : "Failed to save alert rule")
    } finally {
      setSaving(false)
    }
  }

  const handleCancel = () => {
    onClose()
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-background/80 backdrop-blur-sm" onClick={handleCancel} />
      
      <div className="relative w-full max-w-3xl max-h-[90vh] bg-card rounded-xl shadow-2xl border overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b">
          <div className="flex items-center gap-3">
            <Plus className="h-5 w-5 text-primary" />
            <h2 className="text-lg font-semibold">Create Custom Alert Rule</h2>
          </div>
          <button
            onClick={handleCancel}
            aria-label="Close alert builder"
            className="p-2 min-w-[44px] min-h-[44px] flex items-center justify-center hover:bg-muted rounded-lg transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Form */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Rule Basic Info */}
          <div className="space-y-4">
            <div className="space-y-2">
              <label className="text-sm font-medium text-muted-foreground">Rule Name</label>
              <input
                type="text"
                name="name"
                value={formState.name}
                onChange={handleInputChange}
                placeholder="e.g., High Data Drift for Customer Churn Model"
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
              />
            </div>
            
            <div className="space-y-2">
              <label className="text-sm font-medium text-muted-foreground">Description (Optional)</label>
              <textarea
                name="description"
                value={formState.description}
                onChange={handleInputChange}
                placeholder="Describe what this alert rule monitors and when it should trigger..."
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
                rows={3}
              />
            </div>
          </div>

          {/* Metric Selection */}
          <div className="space-y-4">
            <div className="space-y-2">
              <label className="text-sm font-medium text-muted-foreground">Metric to Monitor</label>
              <div className="relative">
                <select
                  value={selectedMetric.id}
                  onChange={(e) => handleMetricChange(AVAILABLE_METRICS.find(m => m.id === e.target.value) || selectedMetric)}
                  className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
                >
                  {AVAILABLE_METRICS.map(metric => (
                    <option key={metric.id} value={metric.id}>
                      {metric.label} {metric.unit && `(${metric.unit})`}
                    </option>
                  ))}
                </select>
                <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                Selected: {selectedMetric.label}{selectedMetric.unit && ` (${selectedMetric.unit})`}
              </p>
            </div>
          </div>

          {/* Condition Builder */}
          <div className="space-y-4">
            <div className="space-y-2">
              <label className="text-sm font-medium text-muted-foreground">Alert Condition</label>
              <div className="grid grid-cols-3 gap-3">
                {/* Metric Value Display */}
                <div className="p-3 bg-muted rounded-lg text-center">
                  <div className="text-xs text-muted-foreground">Current Value</div>
                  <div className="text-2xl font-bold text-primary" id="current-value-display">--</div>
                  <div className="text-xs text-muted-foreground">{selectedMetric.unit}</div>
                </div>
                
                {/* Condition Selector */}
                <div className="space-y-2">
                  <select
                    value={selectedCondition.id}
                    onChange={(e) => handleConditionChange(AVAILABLE_CONDITIONS.find(c => c.id === e.target.value) || selectedCondition)}
                    className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
                  >
                    {AVAILABLE_CONDITIONS.map(condition => (
                      <option key={condition.id} value={condition.id}>
                        {condition.label}
                      </option>
                    ))}
                  </select>
                  <p className="text-xs text-muted-foreground mt-1">
                    Selected: {selectedCondition.label}
                  </p>
                </div>
                
                {/* Threshold Input */}
                <div className="space-y-2">
                  <input
                    type="number"
                    name="threshold"
                    value={formState.threshold}
                    onChange={handleNumberChange}
                    step="0.01"
                    placeholder="Enter threshold value"
                    className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
                  />
                  <p className="text-xs text-muted-foreground mt-1">
                    Threshold: {formState.threshold}{selectedMetric.unit}
                  </p>
                </div>
              </div>
              
              {/* Visual Condition Preview */}
              <div className="mt-4 p-3 bg-muted/50 rounded-lg text-center">
                <div className="text-sm font-medium text-muted-foreground">Condition Preview</div>
                <div className="mt-2 text-xl font-bold">
                  {selectedMetric.label} {selectedCondition.operator} {formState.threshold}{selectedMetric.unit}
                </div>
              </div>
            </div>
          </div>

          {/* Severity & Notifications */}
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              {/* Severity Selector */}
              <div className="space-y-2">
                <label className="text-sm font-medium text-muted-foreground">Alert Severity</label>
                <div className="flex space-x-2">
                  {SEVERITY_LEVELS.map(severity => (
                    <button
                      key={severity.id}
                      onClick={() => handleSeverityChange(severity)}
                      className={cn(
                        "flex-1 p-3 rounded-lg border transition-all",
                        selectedSeverity.id === severity.id 
                          ? `border-${severity.id === "info" ? "blue" : severity.id === "warning" ? "amber" : "red"}-500 bg-${severity.id === "info" ? "blue" : severity.id === "warning" ? "amber" : "red"}-50`
                          : "border-muted hover:bg-muted/50"
                      )}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <div className={cn(
                            "h-4 w-4",
                            severity.id === "info" ? "text-blue-500" : 
                            severity.id === "warning" ? "text-amber-500" : "text-red-500"
                          )}>
                            {severity.id === "info" ? <Activity className="h-4 w-4" /> : 
                             severity.id === "warning" ? <AlertTriangle className="h-4 w-4" /> : 
                             <X className="h-4 w-4" />}
                          </div>
                          <span className="font-medium">{severity.label}</span>
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
              
              {/* Notification Channels */}
              <div className="space-y-2">
                <label className="text-sm font-medium text-muted-foreground">Notification Channels</label>
                <div className="flex flex-wrap gap-2">
                  {NOTIFICATION_CHANNELS.map(channel => (
                    <label key={channel.id} className="flex items-center gap-2 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={selectedChannels.includes(channel.id)}
                        onChange={() => handleChannelToggle(channel.id)}
                        className="h-4 w-4 rounded border-primary text-primary-foreground focus:ring-2 focus:ring-primary"
                      />
                      <span className="text-sm font-medium">{channel.label}</span>
                    </label>
                  ))}
                </div>
                {selectedChannels.length > 0 && (
                  <p className="mt-2 text-xs text-muted-foreground">
                    Selected: {selectedChannels.map(ch => 
                      NOTIFICATION_CHANNELS.find(c => c.id === ch)?.label || ch
                    ).join(", ")}
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Enable/Disable Toggle */}
          <div className="border-t pt-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <label className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={formState.enabled}
                    onChange={(e) => setFormState(prev => ({ ...prev, enabled: e.target.checked }))}
                    className="h-4 w-4 rounded border-primary text-primary-foreground focus:ring-2 focus:ring-primary"
                  />
                  Enabled
                </label>
              </div>
              <div className="text-sm text-muted-foreground">
                Rule will be evaluated every 30 seconds
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t bg-muted/30 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-center gap-2">
            {saveError && (
              <p className="text-sm text-red-500">{saveError}</p>
            )}
            {!saveError && (
              <p className="text-sm text-muted-foreground">
                Alert rules are evaluated continuously and trigger notifications when conditions are met
              </p>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handleCancel}
              disabled={saving}
              className="px-4 py-3 min-h-[44px] bg-muted text-muted-foreground rounded-lg font-medium hover:bg-muted/50 transition-colors disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              onClick={handleSave}
              disabled={saving}
              className="px-4 py-3 min-h-[44px] bg-primary text-primary-foreground rounded-lg font-medium hover:bg-primary/90 transition-colors focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 focus:ring-offset-background disabled:opacity-50 flex items-center gap-2"
            >
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              {saving ? "Saving..." : "Save Rule"}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}