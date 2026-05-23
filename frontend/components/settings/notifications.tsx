"use client"

import { useState } from "react"
import { Bell, Mail, MessageSquare, ShieldAlert, Smartphone, Save } from "lucide-react"
import { Switch } from "@/components/ui/switch"
import { Button } from "@/components/ui/button"
import { toast } from "sonner"

export function NotificationsSettings() {
  const [preferences, setPreferences] = useState({
    email_alerts: true,
    email_digest: false,
    slack_critical: true,
    slack_warning: true,
    push_mobile: false,
    system_auth: true
  })

  const handleSave = () => {
    toast.success("Notification preferences updated")
  }

  return (
    <div className="space-y-8 animate-fade-in-up">
      <div className="flex items-center justify-between">
        <div className="space-y-1">
          <h2 className="text-xl font-bold tracking-tight">Notification Preferences</h2>
          <p className="text-sm text-muted-foreground">Choose how and when you want to be alerted.</p>
        </div>
        <Button onClick={handleSave} className="rounded-xl shadow-sm gap-2 bg-primary hover:bg-primary/90">
          <Save className="w-4 h-4" />
          Save Changes
        </Button>
      </div>

      <div className="grid gap-6">
        {/* Email Section */}
        <div className="bg-card border rounded-2xl border border-border/40 p-6">
          <div className="flex items-center gap-3 mb-6">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Mail className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold">Email Notifications</h3>
              <p className="text-xs text-muted-foreground">Alerts sent to dev-team@company.com</p>
            </div>
          </div>
          
          <div className="space-y-4">
            <div className="flex items-center justify-between py-2">
              <div className="space-y-0.5">
                <label className="text-sm font-semibold">Immediate Alerts</label>
                <p className="text-xs text-muted-foreground">Send an email as soon as an alert fires.</p>
              </div>
              <Switch checked={preferences.email_alerts} onCheckedChange={(val) => setPreferences(p => ({...p, email_alerts: val}))} />
            </div>
            <div className="flex items-center justify-between py-2 border-t border-border/10">
              <div className="space-y-0.5">
                <label className="text-sm font-semibold">Daily Health Digest</label>
                <p className="text-xs text-muted-foreground">Summary of model performance and reflection metrics.</p>
              </div>
              <Switch checked={preferences.email_digest} onCheckedChange={(val) => setPreferences(p => ({...p, email_digest: val}))} />
            </div>
          </div>
        </div>

        {/* Slack Section */}
        <div className="bg-card border rounded-2xl border border-border/40 p-6">
          <div className="flex items-center gap-3 mb-6">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-500/10 text-muted-foreground">
              <MessageSquare className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold">Slack Integration</h3>
              <p className="text-xs text-muted-foreground">Notify #ml-ops channel</p>
            </div>
          </div>
          
          <div className="space-y-4">
            <div className="flex items-center justify-between py-2">
              <div className="space-y-0.5">
                <label className="text-sm font-semibold text-red-500">Critical Failures</label>
                <p className="text-xs text-muted-foreground">Alerts with Priority 1 status.</p>
              </div>
              <Switch checked={preferences.slack_critical} onCheckedChange={(val) => setPreferences(p => ({...p, slack_critical: val}))} />
            </div>
            <div className="flex items-center justify-between py-2 border-t border-border/10">
              <div className="space-y-0.5">
                <label className="text-sm font-semibold">Mirror Deviations</label>
                <p className="text-xs text-muted-foreground">When mirror differential exceeds configured thresholds.</p>
              </div>
              <Switch checked={preferences.slack_warning} onCheckedChange={(val) => setPreferences(p => ({...p, slack_warning: val}))} />
            </div>
          </div>
        </div>

        {/* System Alerts */}
        <div className="bg-card border rounded-2xl border border-border/40 p-6">
          <div className="flex items-center gap-3 mb-6">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-muted/50 text-muted-foreground">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <h3 className="text-sm font-bold">Security & System</h3>
          </div>
          
          <div className="space-y-4">
            <div className="flex items-center justify-between py-2">
              <div className="space-y-0.5">
                <label className="text-sm font-semibold">New Device Login</label>
                <p className="text-xs text-muted-foreground">Notify when your account is accessed from a new IP.</p>
              </div>
              <Switch checked={preferences.system_auth} onCheckedChange={(val) => setPreferences(p => ({...p, system_auth: val}))} />
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
