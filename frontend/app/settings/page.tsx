"use client"

import { useState } from "react"
import { 
  Key, 
  Webhook, 
  Plus, 
  Copy, 
  Trash2, 
  Check,
  AlertTriangle,
  ExternalLink,
  RefreshCw
} from "lucide-react"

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
        <h1 className="text-2xl font-bold">Settings</h1>
        <p className="text-muted-foreground">Manage API keys, webhooks, and integrations</p>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 p-1 bg-muted/50 rounded-lg w-fit">
        <button
          onClick={() => setActiveTab("keys")}
          className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
            activeTab === "keys" 
              ? "bg-background text-foreground shadow-sm" 
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          <Key className="h-4 w-4 inline mr-2" />
          API Keys
        </button>
        <button
          onClick={() => setActiveTab("webhooks")}
          className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
            activeTab === "webhooks" 
              ? "bg-background text-foreground shadow-sm" 
              : "text-muted-foreground hover:text-foreground"
          }`}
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
              <h2 className="text-lg font-semibold">API Keys</h2>
              <p className="text-sm text-muted-foreground">Manage access to the Darpan API</p>
            </div>
            <button 
              onClick={() => setShowCreateKey(true)}
              className="inline-flex items-center gap-2 px-4 py-2 bg-primary text-background rounded-lg hover:opacity-90"
            >
              <Plus className="h-4 w-4" />
              Create Key
            </button>
          </div>

          {keys.length === 0 ? (
            <div className="text-center py-12 border border-dashed border-border rounded-xl">
              <Key className="h-8 w-8 mx-auto mb-3 text-muted-foreground/50" />
              <h3 className="font-medium mb-1">No API keys yet</h3>
              <p className="text-sm text-muted-foreground mb-4">Create your first API key to access the API</p>
              <button 
                onClick={() => setShowCreateKey(true)}
                className="inline-flex items-center gap-2 px-4 py-2 bg-primary text-background rounded-lg"
              >
                <Plus className="h-4 w-4" />
                Create Key
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {keys.map((key) => (
                <div key={key.id} className="p-4 rounded-xl border border-border bg-card/50">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-medium">{key.name}</h3>
                      <p className="text-sm text-muted-foreground font-mono">{key.prefix}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => copyToClipboard(`dk_xxxxxxxx${key.id}`, key.id)}
                        className="p-2 hover:bg-muted rounded-lg"
                      >
                        {copied === key.id ? (
                          <Check className="h-4 w-4 text-foreground" />
                        ) : (
                          <Copy className="h-4 w-4" />
                        )}
                      </button>
                      <button className="p-2 hover:bg-muted rounded-lg">
                        <RefreshCw className="h-4 w-4" />
                      </button>
                      <button className="p-2 hover:bg-muted rounded-lg text-destructive">
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                  <div className="mt-3 flex items-center gap-4 text-xs text-muted-foreground">
                    <span>Created: {key.created}</span>
                    {key.lastUsed && <span>Last used: {key.lastUsed}</span>}
                    <div className="flex gap-1">
                      {key.scopes.map((scope) => (
                        <span key={scope} className="px-2 py-0.5 bg-muted rounded-full">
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
            <div className="fixed inset-0 bg-background/80 flex items-center justify-center z-50">
              <div className="bg-card border border-border rounded-xl p-6 w-full max-w-md">
                <h3 className="text-lg font-semibold mb-4">Create API Key</h3>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium mb-2">Name</label>
                    <input 
                      type="text" 
                      placeholder="e.g., Production Key"
                      className="w-full px-4 py-2 bg-muted/50 border border-border rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-2">Scopes</label>
                    <div className="space-y-2">
                      {["read:all", "write:reflections", "read:models", "admin:*"].map((scope) => (
                        <label key={scope} className="flex items-center gap-2">
                          <input type="checkbox" className="rounded border-border" />
                          <span className="text-sm">{scope}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                </div>
                <div className="flex justify-end gap-2 mt-6">
                  <button 
                    onClick={() => setShowCreateKey(false)}
                    className="px-4 py-2 border border-border rounded-lg"
                  >
                    Cancel
                  </button>
                  <button className="px-4 py-2 bg-primary text-background rounded-lg">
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
              <h2 className="text-lg font-semibold">Webhooks</h2>
              <p className="text-sm text-muted-foreground">Get notified when events occur</p>
            </div>
            <button 
              onClick={() => setShowCreateWebhook(true)}
              className="inline-flex items-center gap-2 px-4 py-2 bg-primary text-background rounded-lg hover:opacity-90"
            >
              <Plus className="h-4 w-4" />
              Add Webhook
            </button>
          </div>

          {webhooks.length === 0 ? (
            <div className="text-center py-12 border border-dashed border-border rounded-xl">
              <Webhook className="h-8 w-8 mx-auto mb-3 text-muted-foreground/50" />
              <h3 className="font-medium mb-1">No webhooks configured</h3>
              <p className="text-sm text-muted-foreground mb-4">Add webhooks to get notified about drift alerts</p>
            </div>
          ) : (
            <div className="space-y-3">
              {webhooks.map((webhook) => (
                <div key={webhook.id} className="p-4 rounded-xl border border-border bg-card/50">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-medium">{webhook.name}</h3>
                      <p className="text-sm text-muted-foreground font-mono flex items-center gap-1">
                        {webhook.url.length > 50 ? webhook.url.slice(0, 50) + "..." : webhook.url}
                        <ExternalLink className="h-3 w-3" />
                      </p>
                    </div>
                    <button
                      onClick={() => toggleWebhook(webhook.id)}
                      className={`w-12 h-6 rounded-full transition-colors ${
                        webhook.enabled ? "bg-primary" : "bg-muted"
                      }`}
                    >
                      <div className={`h-5 w-5 rounded-full bg-background transition-transform ${
                        webhook.enabled ? "translate-x-6" : "translate-x-0.5"
                      }`} />
                    </button>
                  </div>
                  <div className="mt-3 flex items-center gap-4 text-xs text-muted-foreground">
                    {webhook.lastTriggered && <span>Last triggered: {webhook.lastTriggered}</span>}
                    <div className="flex gap-1">
                      {webhook.events.map((event) => (
                        <span key={event} className="px-2 py-0.5 bg-muted rounded-full">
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
            <div className="fixed inset-0 bg-background/80 flex items-center justify-center z-50">
              <div className="bg-card border border-border rounded-xl p-6 w-full max-w-md">
                <h3 className="text-lg font-semibold mb-4">Add Webhook</h3>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium mb-2">Name</label>
                    <input 
                      type="text" 
                      placeholder="e.g., Slack Alerts"
                      className="w-full px-4 py-2 bg-muted/50 border border-border rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-2">URL</label>
                    <input 
                      type="url" 
                      placeholder="https://..."
                      className="w-full px-4 py-2 bg-muted/50 border border-border rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-2">Events</label>
                    <div className="space-y-2">
                      {["drift_detected", "model_degraded", "alert_triggered", "retraining_complete"].map((event) => (
                        <label key={event} className="flex items-center gap-2">
                          <input type="checkbox" className="rounded border-border" />
                          <span className="text-sm">{event}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                </div>
                <div className="flex justify-end gap-2 mt-6">
                  <button 
                    onClick={() => setShowCreateWebhook(false)}
                    className="px-4 py-2 border border-border rounded-lg"
                  >
                    Cancel
                  </button>
                  <button className="px-4 py-2 bg-primary text-background rounded-lg">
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