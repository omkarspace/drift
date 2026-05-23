"use client"

import { useState } from "react"
import { 
  FileText, 
  Search, 
  Filter, 
  Download,
  User,
  Clock,
  Eye,
  Pencil,
  Trash2,
  Key,
  Webhook,
  Settings,
  Plus
} from "lucide-react"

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
  { id: "3", action: "alert.rule.created", resource_type: "alert_rule", user_id: "data scientist@company.com", details: { name: "High Drift Alert", threshold: 0.3 }, timestamp: "2024-01-20T10:00:00Z" },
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

const actionColors: Record<string, string> = {
  "model.created": "text-foreground bg-secondary",
  "model.deleted": "text-destructive bg-destructive/20",
  "api_key.created": "text-muted-foreground bg-muted",
  "webhook.triggered": "text-muted-foreground bg-secondary",
  "alert.rule.created": "text-muted-foreground bg-muted",
  "user.login": "text-muted-foreground bg-muted",
  "workspace.settings_updated": "text-muted-foreground bg-muted",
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
          <h1 className="text-2xl font-bold">Audit Log</h1>
          <p className="text-muted-foreground">Track all system actions for compliance</p>
        </div>
        <button className="inline-flex items-center gap-2 px-4 py-2 border border-border rounded-lg hover:bg-muted">
          <Download className="h-4 w-4" />
          Export
        </button>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search by action or user..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-muted/50 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-cyan-500"
          />
        </div>
        
        <select
          value={filterType || ""}
          onChange={(e) => setFilterType(e.target.value || null)}
          className="px-4 py-2 bg-muted/50 border border-border rounded-lg"
        >
          <option value="">All Resources</option>
          {resourceTypes.map(rt => (
            <option key={rt} value={rt}>{rt}</option>
          ))}
        </select>

        <select
          value={filterAction || ""}
          onChange={(e) => setFilterAction(e.target.value || null)}
          className="px-4 py-2 bg-muted/50 border border-border rounded-lg"
        >
          <option value="">All Actions</option>
          {actions.map(a => (
            <option key={a} value={a}>{a}</option>
          ))}
        </select>
      </div>

      {/* Table */}
      <div className="border border-border rounded-xl overflow-hidden">
        <table className="w-full">
          <thead className="bg-muted/50">
            <tr>
              <th className="px-4 py-3 text-left text-sm font-medium">Action</th>
              <th className="px-4 py-3 text-left text-sm font-medium">Resource</th>
              <th className="px-4 py-3 text-left text-sm font-medium">User</th>
              <th className="px-4 py-3 text-left text-sm font-medium">Details</th>
              <th className="px-4 py-3 text-left text-sm font-medium">Time</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {filtered.map((entry) => {
              const Icon = actionIcons[entry.action] || FileText
              const colorClass = actionColors[entry.action] || "text-muted-foreground bg-muted"
              
              return (
                <tr key={entry.id} className="hover:bg-muted/30">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <div className={`p-1.5 rounded ${colorClass}`}>
                        <Icon className="h-3.5 w-3.5" />
                      </div>
                      <span className="text-sm font-mono">{entry.action}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <span className="text-sm">{entry.resource_type}</span>
                    {entry.resource_id && (
                      <span className="text-muted-foreground text-xs ml-2 font-mono">
                        {entry.resource_id}
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <User className="h-3.5 w-3.5 text-muted-foreground" />
                      <span className="text-sm">{entry.user_id}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <span className="text-xs text-muted-foreground font-mono">
                      {JSON.stringify(entry.details).slice(0, 50)}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1 text-sm text-muted-foreground">
                      <Clock className="h-3.5 w-3.5" />
                      {formatTimestamp(entry.timestamp)}
                    </div>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      {/* Empty State */}
      {filtered.length === 0 && (
        <div className="text-center py-12">
          <FileText className="h-8 w-8 mx-auto mb-3 text-muted-foreground/50" />
          <h3 className="font-medium mb-1">No audit entries</h3>
          <p className="text-sm text-muted-foreground">Try adjusting your filters</p>
        </div>
      )}
    </div>
  )
}