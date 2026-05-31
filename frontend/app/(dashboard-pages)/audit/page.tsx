"use client"

import { useState } from "react"
import {
  FileText,
  Search,
  Download,
  User,
  Clock,
  Eye,
  Pencil,
  Trash2,
  Key,
  Webhook,
  Settings,
  Plus,
  Filter,
} from "lucide-react"
import { cn } from "@/lib/utils"

interface AuditEntry {
  id: string
  action: string
  resource_type: string
  resource_id?: string
  user_id: string
  details: Record<string, any>
  timestamp: string
  ip_address?: string
}

const mockAuditLog: AuditEntry[] = [
  { id: "1", action: "model.created", resource_type: "model", resource_id: "churn-v2", user_id: "admin@company.com", details: { name: "Churn Prediction v2", framework: "sklearn" }, timestamp: "2024-01-20T14:30:00Z", ip_address: "192.168.1.100" },
  { id: "2", action: "api_key.created", resource_type: "api_key", resource_id: "key_abc123", user_id: "admin@company.com", details: { name: "Production Key", scopes: ["read:all"] }, timestamp: "2024-01-20T12:15:00Z", ip_address: "192.168.1.100" },
  { id: "3", action: "alert.rule.created", resource_type: "alert_rule", user_id: "data_scientist@company.com", details: { name: "High Drift Alert", threshold: 0.3 }, timestamp: "2024-01-20T10:00:00Z" },
  { id: "4", action: "webhook.triggered", resource_type: "webhook", resource_id: "wh_slack", user_id: "system", details: { event: "drift_detected", model_id: "fraud-detector" }, timestamp: "2024-01-20T09:45:00Z" },
  { id: "5", action: "user.login", resource_type: "user", user_id: "admin@company.com", details: { method: "email" }, timestamp: "2024-01-20T08:00:00Z", ip_address: "192.168.1.100" },
  { id: "6", action: "workspace.settings_updated", resource_type: "workspace", user_id: "admin@company.com", details: { setting: "notification_preferences" }, timestamp: "2024-01-19T22:00:00Z" },
  { id: "7", action: "model.deleted", resource_type: "model", resource_id: "old-churn-model", user_id: "admin@company.com", details: { reason: "Superseded by v2" }, timestamp: "2024-01-19T18:00:00Z" },
]

const actionIcons: Record<string, any> = {
  "model.created": Plus,
  "model.deleted": Trash2,
  "api_key.created": Key,
  "webhook.triggered": Webhook,
  "alert.rule.created": Plus,
  "user.login": User,
  "workspace.settings_updated": Settings,
}

const iconColor: Record<string, string> = {
  "model.created": "text-emerald-400",
  "model.deleted": "text-rose-400",
  "api_key.created": "text-emerald-400",
  "webhook.triggered": "text-violet-400",
  "alert.rule.created": "text-emerald-400",
  "user.login": "text-cyan-400",
  "workspace.settings_updated": "text-blue-400",
}

const badgeColor: Record<string, string> = {
  "model.created": "bg-emerald-400/10 text-emerald-400",
  "model.deleted": "bg-rose-400/10 text-rose-400",
  "api_key.created": "bg-emerald-400/10 text-emerald-400",
  "webhook.triggered": "bg-violet-400/10 text-violet-400",
  "alert.rule.created": "bg-emerald-400/10 text-emerald-400",
  "user.login": "bg-cyan-400/10 text-cyan-400",
  "workspace.settings_updated": "bg-blue-400/10 text-blue-400",
}

export default function AuditLogPage() {
  const [search, setSearch] = useState("")
  const [filterType, setFilterType] = useState<string | null>(null)
  const [filterAction, setFilterAction] = useState<string | null>(null)

  const filtered = mockAuditLog.filter(entry => {
    const matchesSearch = !search ||
      entry.action.toLowerCase().includes(search.toLowerCase()) ||
      entry.user_id.toLowerCase().includes(search.toLowerCase())
    const matchesType = !filterType || entry.resource_type === filterType
    const matchesAction = !filterAction || entry.action === filterAction
    return matchesSearch && matchesType && matchesAction
  })

  const resourceTypes = [...new Set(mockAuditLog.map(e => e.resource_type))]
  const actions = [...new Set(mockAuditLog.map(e => e.action))]

  const formatTimestamp = (ts: string) => {
    const date = new Date(ts)
    return date.toLocaleString()
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Audit Log</h1>
          <p className="text-sm text-zinc-400 mt-1">Track all system actions for compliance</p>
        </div>
        <button className="inline-flex items-center gap-2 px-4 py-2 glass rounded-xl text-sm text-zinc-400 hover:text-white transition-colors">
          <Download className="h-4 w-4" />
          Export
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500" />
          <input
            type="text"
            placeholder="Search by action or user..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-white/5 border border-white/10 rounded-lg text-white placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-cyan-500/50 text-sm"
          />
        </div>

        <div className="flex gap-2">
          {resourceTypes.map(rt => (
            <button
              key={rt}
              onClick={() => setFilterType(filterType === rt ? null : rt)}
              className={cn(
                "px-3 py-2 rounded-xl text-xs font-medium transition-all",
                filterType === rt
                  ? "bg-white/15 text-white"
                  : "glass text-zinc-400 hover:text-white"
              )}
            >
              {rt.replace("_", " ")}
            </button>
          ))}
        </div>

        <select
          value={filterAction || ""}
          onChange={(e) => setFilterAction(e.target.value || null)}
          className="px-3 py-2.5 bg-white/5 border border-white/10 rounded-lg text-white text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500/50"
        >
          <option value="">All Actions</option>
          {actions.map(a => (
            <option key={a} value={a}>{a}</option>
          ))}
        </select>
      </div>

      {/* Audit Entry List */}
      <div className="space-y-3">
        {filtered.map((entry) => {
          const Icon = actionIcons[entry.action] || FileText
          const iColor = iconColor[entry.action] || "text-zinc-400"
          const bColor = badgeColor[entry.action] || "bg-zinc-400/10 text-zinc-400"

          return (
            <div key={entry.id} className="glass rounded-xl p-4 transition-all glass-hover">
              <div className="flex items-start gap-4">
                {/* Icon */}
                <div className={cn("p-2 rounded-lg shrink-0 bg-white/5", iColor)}>
                  <Icon className="h-4 w-4" />
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-medium text-white">{entry.user_id}</span>
                    <span className="text-xs text-zinc-600">•</span>
                    <span className={cn("px-2 py-0.5 rounded text-xs font-mono", bColor)}>
                      {entry.action}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 mt-1.5 text-xs text-zinc-500">
                    <span className="flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      {formatTimestamp(entry.timestamp)}
                    </span>
                    <span className="capitalize">{entry.resource_type.replace("_", " ")}</span>
                    {entry.resource_id && (
                      <span className="font-mono text-zinc-600">{entry.resource_id}</span>
                    )}
                    {entry.ip_address && (
                      <span className="text-zinc-600">{entry.ip_address}</span>
                    )}
                  </div>
                  <div className="mt-2 text-xs text-zinc-600 font-mono truncate">
                    {JSON.stringify(entry.details)}
                  </div>
                </div>
              </div>
            </div>
          )
        })}
      </div>

      {/* Empty State */}
      {filtered.length === 0 && (
        <div className="glass rounded-xl p-12 text-center">
          <FileText className="h-8 w-8 mx-auto mb-3 text-zinc-600" />
          <h3 className="font-medium text-white mb-1">No audit entries</h3>
          <p className="text-sm text-zinc-500">Try adjusting your filters</p>
        </div>
      )}
    </div>
  )
}
