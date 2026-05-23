"use client"

import { useState } from "react"
import { Globe, Plus, Trash2, Zap, CheckCircle2, XCircle, Settings2 } from "lucide-react"
import { EmptyState } from "@/components/ui/empty-state"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { toast } from "sonner"

interface Webhook {
  id: string
  url: string
  status: "active" | "failing"
  events: string[]
  created_at: string
}

export function WebhooksSettings() {
  const [webhooks, setWebhooks] = useState<Webhook[]>([
    {
      id: "1",
      url: "https://api.slack.com/webhooks/T012345/B012345/...",
      status: "active",
      events: ["Mirror Differential Detected", "System Critical"],
      created_at: "2024-03-20T10:00:00Z"
    }
  ])

  if (webhooks.length === 0) {
    return (
      <EmptyState
        icon={Globe}
        title="No Webhooks"
        description="Notify external services like Slack, PagerDuty, or your own internal APIs when mirror deviation is detected."
        action={{ label: "Add Webhook", onClick: () => toast.info("Add Webhook flow") }}
        accentColor="oklch(0.65 0.2 160)"
      />
    )
  }

  return (
    <div className="space-y-6 animate-fade-in-up">
      <div className="flex items-center justify-between">
        <div className="space-y-1">
          <h2 className="text-xl font-bold tracking-tight">Outbound Webhooks</h2>
          <p className="text-sm text-muted-foreground">Receive real-time notifications at external URLs.</p>
        </div>
        <Button className="rounded-xl shadow-sm gap-2">
          <Plus className="w-4 h-4" />
          Add Webhook
        </Button>
      </div>

      <div className="grid gap-4">
        {webhooks.map((webhook) => (
          <div key={webhook.id} className="bg-card border rounded-2xl border border-border/40 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-6 group transition-all hover:border-border/80">
            <div className="space-y-3 flex-1 min-w-0">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-muted/50 text-muted-foreground">
                  <Zap className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm font-bold truncate pr-4">{webhook.url}</h3>
                  <div className="flex items-center gap-2 mt-1">
                    {webhook.status === "active" ? (
                      <span className="flex items-center gap-1 text-[10px] text-foreground font-bold uppercase tracking-wider">
                        <CheckCircle2 className="w-3 h-3" /> Healthy
                      </span>
                    ) : (
                      <span className="flex items-center gap-1 text-[10px] text-red-500 font-bold uppercase tracking-wider">
                        <XCircle className="w-3 h-3" /> Failing
                      </span>
                    )}
                    <span className="text-muted-foreground/30">•</span>
                    <span className="text-[10px] text-muted-foreground/60 uppercase font-medium tracking-wide">
                      Added {new Date(webhook.created_at).toLocaleDateString()}
                    </span>
                  </div>
                </div>
              </div>
              
              <div className="flex flex-wrap gap-2 pt-1">
                {webhook.events.map(event => (
                  <Badge key={event} variant="secondary" className="bg-primary/5 text-primary border-primary/20 text-[9px] px-2">
                    {event}
                  </Badge>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <Button variant="outline" size="sm" className="rounded-lg h-9 w-9 p-0 bg-transparent">
                <Settings2 className="w-4 h-4 text-muted-foreground" />
              </Button>
              <Button variant="outline" size="sm" className="rounded-lg h-9 w-9 p-0 bg-transparent hover:bg-red-50 dark:hover:bg-red-950/20 border-red-200 dark:border-red-900/30">
                <Trash2 className="w-4 h-4 text-red-500" />
              </Button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
