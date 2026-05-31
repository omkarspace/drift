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
import { cn } from "@/lib/utils"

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

const severityStyles: Record<string, { border: string; color: string; label: string }> = {
  critical: { border: "border-l-rose-500", color: "rose", label: "Critical" },
  warning: { border: "border-l-amber-500", color: "amber", label: "Warning" },
  info: { border: "border-l-emerald-500", color: "emerald", label: "Info" },
}

export default function AlertRulesPage() {
  const [rules, setRules] = useState(mockRules)
  const [showCreate, setShowCreate] = useState(false)
  const [editingRule, setEditingRule] = useState<AlertRule | null>(null)

  const toggleRule = (id: string) => {
    setRules(rules.map(r => r.id === id ? { ...r, enabled: !r.enabled } : r))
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
          <h1 className="text-2xl font-bold text-white">Alert Rules</h1>
          <p className="text-sm text-zinc-400 mt-1">Configure when to get notified about model issues</p>
        </div>
        <button
          onClick={() => setShowCreate(true)}
          className="inline-flex items-center gap-2 px-4 py-2 bg-white text-zinc-900 rounded-lg hover:bg-white/90 font-medium text-sm"
        >
          <Plus className="h-4 w-4" />
          Create Rule
        </button>
      </div>

      <div className="space-y-3">
        {rules.map((rule) => {
          const sev = severityStyles[rule.severity]
          return (
            <div
              key={rule.id}
              className={cn(
                "glass rounded-xl p-5 border-l-4 transition-all duration-300",
                sev.border,
                !rule.enabled && "opacity-50"
              )}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <button
                    onClick={() => toggleRule(rule.id)}
                    className={cn(
                      "relative w-10 h-5 rounded-full transition-all duration-300",
                      rule.enabled ? "bg-emerald-500/50" : "bg-white/10"
                    )}
                  >
                    <div className={cn(
                      "absolute top-0.5 h-4 w-4 rounded-full bg-white transition-all duration-300 shadow-sm",
                      rule.enabled ? "left-[22px]" : "left-0.5"
                    )} />
                  </button>

                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-medium text-white">{rule.name}</h3>
                      <span className={cn(
                        "px-2 py-0.5 rounded-full text-xs font-medium border",
                        `bg-${sev.color}/20 text-${sev.color} border-${sev.color}/30`
                      )}>
                        {rule.severity}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-sm text-zinc-400 mt-1">
                      {getMetricIcon(rule.metric)}
                      <span>{metrics.find(m => m.value === rule.metric)?.label || rule.metric}</span>
                      <span className="text-zinc-500 font-mono">
                        {rule.condition === "above" ? ">" : rule.condition === "below" ? "<" : "≠"}
                      </span>
                      <span className="font-mono text-zinc-300">{rule.threshold}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-4">
                  <div className="flex items-center gap-2 text-sm text-zinc-400">
                    {rule.channels.length > 0 ? (
                      rule.channels.map(c => (
                        <span key={c} className="px-2 py-0.5 bg-white/5 rounded-full text-xs">{c}</span>
                      ))
                    ) : (
                      <span className="flex items-center gap-1 text-zinc-500">
                        <VolumeX className="h-3 w-3" />
                        No channels
                      </span>
                    )}
                  </div>

                  <div className="flex gap-1">
                    <button
                      onClick={() => setEditingRule(rule)}
                      className="p-2 hover:bg-white/5 rounded-lg text-zinc-400 hover:text-white transition-colors"
                    >
                      <Edit className="h-4 w-4" />
                    </button>
                    <button className="p-2 hover:bg-white/5 rounded-lg text-rose-400 hover:text-rose-300 transition-colors">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>

              <div className="mt-3 pt-3 border-t border-white/5 flex items-center justify-between text-xs text-zinc-500">
                <span>Cooldown: {rule.cooldownMinutes} min</span>
                <span className={cn(
                  rule.enabled ? "text-emerald-400" : "text-zinc-500"
                )}>
                  {rule.enabled ? "Active" : "Disabled"}
                </span>
              </div>
            </div>
          )
        })}
      </div>

      {rules.length === 0 && (
        <div className="text-center py-12 border border-dashed border-white/10 rounded-xl">
          <Bell className="h-8 w-8 mx-auto mb-3 text-zinc-500" />
          <h3 className="font-medium text-white mb-1">No alert rules</h3>
          <p className="text-sm text-zinc-400 mb-4">Create your first alert to get notified</p>
          <button
            onClick={() => setShowCreate(true)}
            className="inline-flex items-center gap-2 px-4 py-2 bg-white text-zinc-900 rounded-lg font-medium text-sm hover:bg-white/90"
          >
            <Plus className="h-4 w-4" />
            Create Rule
          </button>
        </div>
      )}

      {(showCreate || editingRule) && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50">
          <div className="glass rounded-2xl p-6 w-full max-w-lg">
            <h3 className="text-lg font-semibold text-white mb-4">
              {editingRule ? "Edit Rule" : "Create Alert Rule"}
            </h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-zinc-300 mb-2">Rule Name</label>
                <input
                  type="text"
                  defaultValue={editingRule?.name || ""}
                  className="w-full px-4 py-2.5 bg-white/5 border border-white/10 rounded-lg text-white placeholder-zinc-500 focus:outline-none focus:border-white/20"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-zinc-300 mb-2">Metric</label>
                <select
                  defaultValue={editingRule?.metric || "drift_score"}
                  className="w-full px-4 py-2.5 bg-white/5 border border-white/10 rounded-lg text-white focus:outline-none focus:border-white/20"
                >
                  {metrics.map(m => (
                    <option key={m.value} value={m.value}>{m.label}</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-zinc-300 mb-2">Condition</label>
                  <select
                    defaultValue={editingRule?.condition || "above"}
                    className="w-full px-4 py-2.5 bg-white/5 border border-white/10 rounded-lg text-white focus:outline-none focus:border-white/20"
                  >
                    <option value="above">Above</option>
                    <option value="below">Below</option>
                    <option value="changes">Changes by</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-zinc-300 mb-2">Threshold</label>
                  <input
                    type="number"
                    step="0.01"
                    defaultValue={editingRule?.threshold || 0.3}
                    className="w-full px-4 py-2.5 bg-white/5 border border-white/10 rounded-lg text-white placeholder-zinc-500 focus:outline-none focus:border-white/20"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-zinc-300 mb-2">Severity</label>
                  <select
                    defaultValue={editingRule?.severity || "warning"}
                    className="w-full px-4 py-2.5 bg-white/5 border border-white/10 rounded-lg text-white focus:outline-none focus:border-white/20"
                  >
                    <option value="info">Info</option>
                    <option value="warning">Warning</option>
                    <option value="critical">Critical</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-zinc-300 mb-2">Cooldown (min)</label>
                  <input
                    type="number"
                    defaultValue={editingRule?.cooldownMinutes || 30}
                    className="w-full px-4 py-2.5 bg-white/5 border border-white/10 rounded-lg text-white placeholder-zinc-500 focus:outline-none focus:border-white/20"
                  />
                </div>
              </div>
            </div>
            <div className="flex justify-end gap-2 mt-6">
              <button
                onClick={() => { setShowCreate(false); setEditingRule(null); }}
                className="px-4 py-2 border border-white/10 rounded-lg text-zinc-300 hover:bg-white/5 transition-colors"
              >
                Cancel
              </button>
              <button className="px-4 py-2 bg-white text-zinc-900 rounded-lg font-medium hover:bg-white/90 transition-colors">
                {editingRule ? "Save" : "Create"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
