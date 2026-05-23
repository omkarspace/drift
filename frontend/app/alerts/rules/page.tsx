"use client"

import { useState } from "react"
import { 
  Bell, 
  Plus, 
  AlertTriangle, 
  TrendingUp, 
  Activity,
  Clock,
  VolumeX,
  Trash2,
  Edit
} from "lucide-react"

interface AlertRule {
  id: string
  name: string
  metric: string
  condition: "above" | "below" | "changes"
  threshold: number
  severity: "info" | "warning" | "critical"
  channels: string[]
  enabled: boolean
  cooldownMinutes: number
}

const mockRules: AlertRule[] = [
  { id: "1", name: "High Drift Alert", metric: "drift_score", condition: "above", threshold: 0.3, severity: "critical", channels: ["Slack", "Email"], enabled: true, cooldownMinutes: 30 },
  { id: "2", name: "Low Accuracy Warning", metric: "accuracy", condition: "below", threshold: 0.85, severity: "warning", channels: ["Slack"], enabled: true, cooldownMinutes: 60 },
  { id: "3", name: "Prediction Latency", metric: "latency_p99", condition: "above", threshold: 500, severity: "info", channels: [], enabled: false, cooldownMinutes: 15 },
  { id: "4", name: "Data Quality Issue", metric: "null_ratio", condition: "above", threshold: 0.05, severity: "warning", channels: ["Email"], enabled: true, cooldownMinutes: 120 },
]

const metrics = [
  { value: "drift_score", label: "Drift Score (Distortion)" },
  { value: "accuracy", label: "Prediction Accuracy" },
  { value: "precision", label: "Precision" },
  { value: "recall", label: "Recall" },
  { value: "f1_score", label: "F1 Score" },
  { value: "latency_p50", label: "Latency P50 (ms)" },
  { value: "latency_p99", label: "Latency P99 (ms)" },
  { value: "null_ratio", label: "Null Value Ratio" },
  { value: "prediction_volume", label: "Prediction Volume" },
]

export default function AlertRulesPage() {
  const [rules, setRules] = useState(mockRules)
  const [showCreate, setShowCreate] = useState(false)
  const [editingRule, setEditingRule] = useState<AlertRule | null>(null)

  const toggleRule = (id: string) => {
    setRules(rules.map(r => r.id === id ? { ...r, enabled: !r.enabled } : r))
  }

  const getSeverityColor = (severity: string) => {
    switch(severity) {
      case "critical": return "text-destructive bg-destructive/20"
      case "warning": return "text-muted-foreground bg-secondary"
      default: return "text-muted-foreground bg-muted"
    }
  }

  const getMetricIcon = (metric: string) => {
    if (metric.includes("drift")) return <TrendingUp className="h-4 w-4" />
    if (metric.includes("latency")) return <Clock className="h-4 w-4" />
    return <Activity className="h-4 w-4" />
  }

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Alert Rules</h1>
          <p className="text-muted-foreground">Configure when to get notified about model issues</p>
        </div>
        <button 
          onClick={() => setShowCreate(true)}
          className="inline-flex items-center gap-2 px-4 py-2 bg-primary text-background rounded-lg hover:opacity-90"
        >
          <Plus className="h-4 w-4" />
          Create Rule
        </button>
      </div>

      {/* Rules List */}
      <div className="space-y-3">
        {rules.map((rule) => (
          <div key={rule.id} className={`p-4 rounded-xl border bg-card/50 transition-opacity ${!rule.enabled && "opacity-60"}`}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <button
                  onClick={() => toggleRule(rule.id)}
                  className={`w-12 h-6 rounded-full transition-colors ${
                    rule.enabled ? "bg-primary" : "bg-muted"
                  }`}
                >
                  <div className={`h-5 w-5 rounded-full bg-background transition-transform ${
                    rule.enabled ? "translate-x-6" : "translate-x-0.5"
                  }`} />
                </button>
                
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-medium">{rule.name}</h3>
                    <span className={`px-2 py-0.5 rounded-full text-xs ${getSeverityColor(rule.severity)}`}>
                      {rule.severity}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-muted-foreground mt-1">
                    {getMetricIcon(rule.metric)}
                    <span>{metrics.find(m => m.value === rule.metric)?.label || rule.metric}</span>
                    <span className="text-muted-foreground font-mono">
                      {rule.condition === "above" ? ">" : rule.condition === "below" ? "<" : "≠"}
                    </span>
                    <span className="font-mono">{rule.threshold}</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  {rule.channels.length > 0 ? (
                    rule.channels.map(c => (
                      <span key={c} className="px-2 py-0.5 bg-muted rounded-full">{c}</span>
                    ))
                  ) : (
                    <span className="flex items-center gap-1">
                      <VolumeX className="h-3 w-3" />
                      No channels
                    </span>
                  )}
                </div>
                
                <div className="flex gap-1">
                  <button 
                    onClick={() => setEditingRule(rule)}
                    className="p-2 hover:bg-muted rounded-lg"
                  >
                    <Edit className="h-4 w-4" />
                  </button>
                  <button className="p-2 hover:bg-muted rounded-lg text-destructive">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>

            <div className="mt-3 pt-3 border-t border-border/20 flex items-center justify-between text-xs text-muted-foreground">
              <span>Cooldown: {rule.cooldownMinutes} min</span>
              <span className="text-muted-foreground">
                {rule.enabled ? "Active" : "Disabled"}
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* Empty State */}
      {rules.length === 0 && (
        <div className="text-center py-12 border border-dashed border-border rounded-xl">
          <Bell className="h-8 w-8 mx-auto mb-3 text-muted-foreground/50" />
          <h3 className="font-medium mb-1">No alert rules</h3>
          <p className="text-sm text-muted-foreground mb-4">Create your first alert to get notified</p>
          <button 
            onClick={() => setShowCreate(true)}
            className="inline-flex items-center gap-2 px-4 py-2 bg-primary text-background rounded-lg"
          >
            <Plus className="h-4 w-4" />
            Create Rule
          </button>
        </div>
      )}

      {/* Create/Edit Modal */}
      {(showCreate || editingRule) && (
        <div className="fixed inset-0 bg-background/80 flex items-center justify-center z-50">
          <div className="bg-card border border-border rounded-xl p-6 w-full max-w-md">
            <h3 className="text-lg font-semibold mb-4">
              {editingRule ? "Edit Rule" : "Create Alert Rule"}
            </h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2">Rule Name</label>
                <input 
                  type="text" 
                  defaultValue={editingRule?.name || ""}
                  className="w-full px-4 py-2 bg-muted/50 border border-border rounded-lg"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium mb-2">Metric</label>
                <select 
                  defaultValue={editingRule?.metric || "drift_score"}
                  className="w-full px-4 py-2 bg-muted/50 border border-border rounded-lg"
                >
                  {metrics.map(m => (
                    <option key={m.value} value={m.value}>{m.label}</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-2">Condition</label>
                  <select 
                    defaultValue={editingRule?.condition || "above"}
                    className="w-full px-4 py-2 bg-muted/50 border border-border rounded-lg"
                  >
                    <option value="above">Above</option>
                    <option value="below">Below</option>
                    <option value="changes">Changes by</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2">Threshold</label>
                  <input 
                    type="number" 
                    step="0.01"
                    defaultValue={editingRule?.threshold || 0.3}
                    className="w-full px-4 py-2 bg-muted/50 border border-border rounded-lg"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-2">Severity</label>
                  <select 
                    defaultValue={editingRule?.severity || "warning"}
                    className="w-full px-4 py-2 bg-muted/50 border border-border rounded-lg"
                  >
                    <option value="info">Info</option>
                    <option value="warning">Warning</option>
                    <option value="critical">Critical</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2">Cooldown (min)</label>
                  <input 
                    type="number" 
                    defaultValue={editingRule?.cooldownMinutes || 30}
                    className="w-full px-4 py-2 bg-muted/50 border border-border rounded-lg"
                  />
                </div>
              </div>
            </div>
            <div className="flex justify-end gap-2 mt-6">
              <button 
                onClick={() => { setShowCreate(false); setEditingRule(null); }}
                className="px-4 py-2 border border-border rounded-lg"
              >
                Cancel
              </button>
              <button className="px-4 py-2 bg-primary text-background rounded-lg">
                {editingRule ? "Save" : "Create"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}