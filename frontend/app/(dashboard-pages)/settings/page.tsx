"use client"

import { useState } from "react"
import {
  Key,
  Webhook,
  Plus,
  Copy,
  Trash2,
  Check,
  ExternalLink,
  RefreshCw,
  X,
} from "lucide-react"
import { cn } from "@/lib/utils"

interface APIKey {
  id: string
  name: string
  prefix: string
  scopes: string[]
  created: string
  lastUsed?: string
}

interface WebhookConfig {
  id: string
  name: string
  url: string
  events: string[]
  enabled: boolean
  lastTriggered?: string
}

const mockKeys: APIKey[] = [
  { id: "1", name: "Production Key", prefix: "dk_a1b2c3...", scopes: ["read:all", "write:reflections"], created: "2024-01-15", lastUsed: "2 hours ago" },
  { id: "2", name: "Staging Key", prefix: "dk_d4e5f6...", scopes: ["read:models"], created: "2024-01-20" },
]

const mockWebhooks: WebhookConfig[] = [
  { id: "1", name: "Slack Alerts", url: "https://hooks.slack.com/...", events: ["drift_detected", "model_degraded"], enabled: true, lastTriggered: "1 day ago" },
  { id: "2", name: "PagerDuty", url: "https://events.pagerduty.com/...", events: ["alert_triggered"], enabled: false },
]

export default function SettingsPage() {
  const [activeTab, setActiveTab] = useState<"keys" | "webhooks">("keys")
  const [copied, setCopied] = useState<string | null>(null)
  const [keys, setKeys] = useState(mockKeys)
  const [webhooks, setWebhooks] = useState(mockWebhooks)
  const [showCreateKey, setShowCreateKey] = useState(false)
  const [showCreateWebhook, setShowCreateWebhook] = useState(false)

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text)
    setCopied(id)
    setTimeout(() => setCopied(null), 2000)
  }

  const toggleWebhook = (id: string) => {
    setWebhooks(webhooks.map(w =>
      w.id === id ? { ...w, enabled: !w.enabled } : w
    ))
  }

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-white">Settings</h1>
        <p className="text-white/60">Manage API keys, webhooks, and integrations</p>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 p-1 glass rounded-xl w-fit">
        <button
          onClick={() => setActiveTab("keys")}
          className={cn(
            "px-4 py-2 rounded-lg text-sm font-medium transition-all",
            activeTab === "keys"
              ? "bg-white/10 text-white shadow-sm"
              : "text-white/50 hover:text-white hover:bg-white/5"
          )}
        >
          <Key className="h-4 w-4 inline mr-2" />
          API Keys
        </button>
        <button
          onClick={() => setActiveTab("webhooks")}
          className={cn(
            "px-4 py-2 rounded-lg text-sm font-medium transition-all",
            activeTab === "webhooks"
              ? "bg-white/10 text-white shadow-sm"
              : "text-white/50 hover:text-white hover:bg-white/5"
          )}
        >
          <Webhook className="h-4 w-4 inline mr-2" />
          Webhooks
        </button>
      </div>

      {/* API Keys Tab */}
      {activeTab === "keys" && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold text-white">API Keys</h2>
              <p className="text-sm text-white/60">Manage access to the Darpan API</p>
            </div>
            <button
              onClick={() => setShowCreateKey(true)}
              className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-500 text-white rounded-lg hover:bg-emerald-600 transition-colors"
            >
              <Plus className="h-4 w-4" />
              Create Key
            </button>
          </div>

          {keys.length === 0 ? (
            <div className="text-center py-12 glass rounded-xl">
              <Key className="h-8 w-8 mx-auto mb-3 text-white/30" />
              <h3 className="font-medium text-white mb-1">No API keys yet</h3>
              <p className="text-sm text-white/60 mb-4">Create your first API key to access the API</p>
              <button
                onClick={() => setShowCreateKey(true)}
                className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-500 text-white rounded-lg hover:bg-emerald-600 transition-colors"
              >
                <Plus className="h-4 w-4" />
                Create Key
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {keys.map((key) => (
                <div key={key.id} className="glass rounded-xl p-5">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-medium text-white">{key.name}</h3>
                      <p className="font-mono text-sm bg-white/5 rounded px-2 py-1 mt-1 inline-block text-white/70">{key.prefix}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => copyToClipboard(`dk_xxxxxxxx${key.id}`, key.id)}
                        className="p-2 glass rounded-lg hover:bg-white/10 transition-colors"
                      >
                        {copied === key.id ? (
                          <Check className="h-4 w-4 text-emerald-400" />
                        ) : (
                          <Copy className="h-4 w-4 text-white/70" />
                        )}
                      </button>
                      <button className="p-2 glass rounded-lg hover:bg-white/10 transition-colors">
                        <RefreshCw className="h-4 w-4 text-white/70" />
                      </button>
                      <button className="p-2 glass rounded-lg hover:bg-white/10 transition-colors">
                        <Trash2 className="h-4 w-4 text-red-400" />
                      </button>
                    </div>
                  </div>
                  <div className="mt-3 flex items-center gap-4 text-xs text-white/50">
                    <span>Created: {key.created}</span>
                    {key.lastUsed && <span>Last used: {key.lastUsed}</span>}
                    <div className="flex gap-1">
                      {key.scopes.map((scope) => (
                        <span key={scope} className="px-2 py-0.5 bg-white/5 rounded-full text-white/60">
                          {scope}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Create Key Modal */}
          {showCreateKey && (
            <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50">
              <div className="glass rounded-xl p-6 w-full max-w-md">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold text-white">Create API Key</h3>
                  <button onClick={() => setShowCreateKey(false)} className="p-1 glass rounded-lg hover:bg-white/10">
                    <X className="h-4 w-4 text-white/70" />
                  </button>
                </div>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-white/80 mb-2">Name</label>
                    <input
                      type="text"
                      placeholder="e.g., Production Key"
                      className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-2.5 text-white placeholder-white/30 focus:outline-none focus:border-emerald-500/50"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-white/80 mb-2">Scopes</label>
                    <div className="space-y-2">
                      {["read:all", "write:reflections", "read:models", "admin:*"].map((scope) => (
                        <label key={scope} className="flex items-center gap-2 cursor-pointer">
                          <input type="checkbox" className="rounded border-white/20 bg-white/5 text-emerald-500 focus:ring-emerald-500/30" />
                          <span className="text-sm text-white/70">{scope}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                </div>
                <div className="flex justify-end gap-2 mt-6">
                  <button
                    onClick={() => setShowCreateKey(false)}
                    className="px-4 py-2 glass rounded-lg text-white/70 hover:bg-white/10 transition-colors"
                  >
                    Cancel
                  </button>
                  <button className="px-4 py-2 bg-emerald-500 text-white rounded-lg hover:bg-emerald-600 transition-colors">
                    Create
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Webhooks Tab */}
      {activeTab === "webhooks" && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold text-white">Webhooks</h2>
              <p className="text-sm text-white/60">Get notified when events occur</p>
            </div>
            <button
              onClick={() => setShowCreateWebhook(true)}
              className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-500 text-white rounded-lg hover:bg-emerald-600 transition-colors"
            >
              <Plus className="h-4 w-4" />
              Add Webhook
            </button>
          </div>

          {webhooks.length === 0 ? (
            <div className="text-center py-12 glass rounded-xl">
              <Webhook className="h-8 w-8 mx-auto mb-3 text-white/30" />
              <h3 className="font-medium text-white mb-1">No webhooks configured</h3>
              <p className="text-sm text-white/60 mb-4">Add webhooks to get notified about drift alerts</p>
            </div>
          ) : (
            <div className="space-y-3">
              {webhooks.map((webhook) => (
                <div key={webhook.id} className="glass rounded-xl p-5">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-medium text-white">{webhook.name}</h3>
                      <p className="font-mono text-sm bg-white/5 rounded px-2 py-1 mt-1 inline-flex items-center gap-1 text-white/70">
                        {webhook.url.length > 50 ? webhook.url.slice(0, 50) + "..." : webhook.url}
                        <ExternalLink className="h-3 w-3" />
                      </p>
                    </div>
                    <button
                      onClick={() => toggleWebhook(webhook.id)}
                      className={cn(
                        "w-12 h-6 rounded-full transition-colors relative",
                        webhook.enabled ? "bg-emerald-500" : "bg-white/10"
                      )}
                    >
                      <div className={cn(
                        "h-5 w-5 rounded-full bg-white transition-transform absolute top-0.5",
                        webhook.enabled ? "translate-x-6" : "translate-x-0.5"
                      )} />
                    </button>
                  </div>
                  <div className="mt-3 flex items-center gap-4 text-xs text-white/50">
                    {webhook.lastTriggered && <span>Last triggered: {webhook.lastTriggered}</span>}
                    <div className="flex gap-1">
                      {webhook.events.map((event) => (
                        <span key={event} className="px-2 py-0.5 bg-white/5 rounded-full text-white/60">
                          {event}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Create Webhook Modal */}
          {showCreateWebhook && (
            <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50">
              <div className="glass rounded-xl p-6 w-full max-w-md">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold text-white">Add Webhook</h3>
                  <button onClick={() => setShowCreateWebhook(false)} className="p-1 glass rounded-lg hover:bg-white/10">
                    <X className="h-4 w-4 text-white/70" />
                  </button>
                </div>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-white/80 mb-2">Name</label>
                    <input
                      type="text"
                      placeholder="e.g., Slack Alerts"
                      className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-2.5 text-white placeholder-white/30 focus:outline-none focus:border-emerald-500/50"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-white/80 mb-2">URL</label>
                    <input
                      type="url"
                      placeholder="https://..."
                      className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-2.5 text-white placeholder-white/30 focus:outline-none focus:border-emerald-500/50"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-white/80 mb-2">Events</label>
                    <div className="space-y-2">
                      {["drift_detected", "model_degraded", "alert_triggered", "retraining_complete"].map((event) => (
                        <label key={event} className="flex items-center gap-2 cursor-pointer">
                          <input type="checkbox" className="rounded border-white/20 bg-white/5 text-emerald-500 focus:ring-emerald-500/30" />
                          <span className="text-sm text-white/70">{event}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                </div>
                <div className="flex justify-end gap-2 mt-6">
                  <button
                    onClick={() => setShowCreateWebhook(false)}
                    className="px-4 py-2 glass rounded-lg text-white/70 hover:bg-white/10 transition-colors"
                  >
                    Cancel
                  </button>
                  <button className="px-4 py-2 bg-emerald-500 text-white rounded-lg hover:bg-emerald-600 transition-colors">
                    Add Webhook
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
