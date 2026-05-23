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

const AVAILABLE_METRICS = [
  { id: "model_data_drift", label: "Data Drift Score", unit: "", category: "Drift" },
  { id: "model_prediction_drift", label: "Prediction Drift Score", unit: "", category: "Drift" },
  { id: "model_accuracy", label: "Model Accuracy", unit: "", category: "Performance" },
  { id: "model_precision", label: "Model Precision", unit: "", category: "Performance" },
  { id: "model_recall", label: "Model Recall", unit: "", category: "Performance" },
]

const AVAILABLE_CONDITIONS = [
  { id: "gt", label: "Greater Than (>)", operator: ">" },
  { id: "lt", label: "Less Than (<)", operator: "<" },
  { id: "gte", label: "Greater Than or Equal (>=)", operator: ">=" },
  { id: "lte", label: "Less Than or Equal (<=)", operator: "<=" },
]

const SEVERITY_LEVELS = [
  { id: "info", label: "Info", color: "text-primary", bgColor: "bg-blue-50" },
  { id: "warning", label: "Warning", color: "text-muted-foreground", bgColor: "bg-amber-50" },
  { id: "critical", label: "Critical", color: "text-red-500", bgColor: "bg-red-50" }
]

const NOTIFICATION_CHANNELS = [
  { id: "slack", label: "Slack" },
  { id: "email", label: "Email" },
  { id: "webhook", label: "Webhook" }
]

export interface CustomAlertRule {
  id: string
  name: string
  description: string
  metricId: string
  condition: "gt" | "lt" | "gte" | "lte"
  threshold: number
  severity: "info" | "warning" | "critical"
  enabled: boolean
  channels: ("slack" | "email" | "webhook")[]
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
  })

  const [selectedMetric, setSelectedMetric] = useState(AVAILABLE_METRICS[0])
  const [selectedSeverity, setSelectedSeverity] = useState(SEVERITY_LEVELS[1])
  const [selectedChannels, setSelectedChannels] = useState<string[]>([])

  const handleChannelToggle = (channelId: string) => {
    setSelectedChannels(prev => {
      const next = prev.includes(channelId)
        ? prev.filter(id => id !== channelId)
        : [...prev, channelId]
      setFormState(p => ({
        ...p,
        channels: next as ("slack" | "email" | "webhook")[]
      }))
      return next
    })
  }

  const handleSave = () => {
    if (!formState.name.trim()) return
    if (formState.channels.length === 0) return
    
    if (onSave) {
      onSave(formState)
    }
    onClose()
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-background/80 backdrop-blur-sm" onClick={onClose} />
      
      <div className="relative w-full max-w-3xl max-h-[90vh] bg-card rounded-xl shadow-2xl border overflow-hidden flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b">
          <div className="flex items-center gap-3">
            <Plus className="h-5 w-5 text-primary" />
            <h2 className="text-lg font-semibold">Create Custom Alert Rule</h2>
          </div>
          <button
            onClick={onClose}
            className="p-2 min-w-[44px] min-h-[44px] flex items-center justify-center hover:bg-muted rounded-lg transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          <div className="space-y-4">
            <div className="space-y-2">
              <label className="text-sm font-medium text-muted-foreground">Rule Name</label>
              <input
                type="text"
                name="name"
                value={formState.name}
                onChange={(e) => setFormState(prev => ({ ...prev, name: e.target.value }))}
                placeholder="e.g., High Data Drift Alert"
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
              />
            </div>
          </div>

          <div className="space-y-4">
            <div className="space-y-2">
              <label className="text-sm font-medium text-muted-foreground">Metric to Monitor</label>
              <select
                value={selectedMetric.id}
                onChange={(e) => {
                  const metric = AVAILABLE_METRICS.find(m => m.id === e.target.value) || selectedMetric
                  setSelectedMetric(metric)
                  setFormState(prev => ({ ...prev, metricId: metric.id }))
                }}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
              >
                {AVAILABLE_METRICS.map(metric => (
                  <option key={metric.id} value={metric.id}>
                    {metric.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-sm font-medium text-muted-foreground">Alert Severity</label>
              <div className="flex space-x-2">
                {SEVERITY_LEVELS.map(severity => (
                  <button
                    key={severity.id}
                    onClick={() => {
                      setSelectedSeverity(severity)
                      setFormState(prev => ({ ...prev, severity: severity.id as "info" | "warning" | "critical" }))
                    }}
                    className={cn(
                      "flex-1 p-3 rounded-lg border transition-all",
                      selectedSeverity.id === severity.id 
                        ? "border-current bg-current/10" 
                        : "border-muted hover:bg-muted/50"
                    )}
                  >
                    <span className={`font-medium ${severity.color}`}>{severity.label}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-muted-foreground">Threshold</label>
              <input
                type="number"
                name="threshold"
                value={formState.threshold}
                onChange={(e) => setFormState(prev => ({ ...prev, threshold: parseFloat(e.target.value) || 0 }))}
                step="0.01"
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
              />
            </div>
          </div>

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
          </div>
        </div>

        <div className="px-6 py-4 border-t bg-muted/30 flex items-center justify-end gap-2">
          <button
            onClick={onClose}
            className="px-4 py-3 min-h-[44px] bg-muted text-muted-foreground rounded-lg font-medium hover:bg-muted/50 transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            className="px-4 py-3 min-h-[44px] bg-primary text-primary-foreground rounded-lg font-medium hover:bg-primary/90 transition-colors focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 focus:ring-offset-background flex items-center gap-2"
          >
            <Save className="h-4 w-4" />
            Save Rule
          </button>
        </div>
      </div>
    </div>
  )
}