"use client"

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { APIKeysSettings } from "@/components/settings/api-keys"
import { WebhooksSettings } from "@/components/settings/webhooks"
import { NotificationsSettings } from "@/components/settings/notifications"
import { 
  Settings, 
  Key, 
  Globe, 
  Bell, 
  ShieldCheck, 
  User as UserIcon,
  CreditCard
} from "lucide-react"

export default function SettingsPage() {
  return (
    <div className="w-full max-w-6xl mx-auto py-6 sm:py-10 animate-fade-in">
      <div className="mb-8 space-y-1">
        <h1 className="text-3xl font-black tracking-tight gradient-text">Settings</h1>
        <p className="text-muted-foreground">Manage your platform configuration, API access, and notification preferences.</p>
      </div>

      <Tabs defaultValue="general" className="space-y-8">
        <div className="glass rounded-2xl p-1 border border-border/40 inline-flex">
          <TabsList className="bg-transparent border-none">
            <TabsTrigger value="general" className="rounded-xl data-[state=active]:glass-strong data-[state=active]:shadow-sm gap-2">
              <Settings className="w-4 h-4" />
              <span className="hidden sm:inline">General</span>
            </TabsTrigger>
            <TabsTrigger value="apikeys" className="rounded-xl data-[state=active]:glass-strong data-[state=active]:shadow-sm gap-2">
              <Key className="w-4 h-4" />
              <span className="hidden sm:inline">API Keys</span>
            </TabsTrigger>
            <TabsTrigger value="webhooks" className="rounded-xl data-[state=active]:glass-strong data-[state=active]:shadow-sm gap-2">
              <Globe className="w-4 h-4" />
              <span className="hidden sm:inline">Webhooks</span>
            </TabsTrigger>
            <TabsTrigger value="notifications" className="rounded-xl data-[state=active]:glass-strong data-[state=active]:shadow-sm gap-2">
              <Bell className="w-4 h-4" />
              <span className="hidden sm:inline">Notifications</span>
            </TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="general" className="mt-0 space-y-6">
          <div className="grid gap-6">
            {/* Account Info Card */}
            <div className="glass-strong rounded-2xl border border-border/40 p-8 flex flex-col md:flex-row items-start gap-8">
              <div className="flex h-20 w-20 items-center justify-center rounded-[2rem] bg-primary/10 text-primary shrink-0">
                <UserIcon className="h-10 w-10" />
              </div>
              <div className="flex-1 space-y-4">
                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Display Name</label>
                    <p className="font-semibold">Drift Admin</p>
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Email Address</label>
                    <p className="font-semibold">admin@drift.app</p>
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Role</label>
                    <div className="flex items-center gap-2">
                      <ShieldCheck className="w-4 h-4 text-emerald-500" />
                      <p className="font-semibold text-emerald-500">Platform Admin</p>
                    </div>
                  </div>
                </div>
                <button className="text-xs font-bold text-primary hover:underline uppercase tracking-tight">Edit Profile Details</button>
              </div>
            </div>

            {/* Plan Info Card */}
            <div className="glass-strong rounded-2xl border border-border/40 p-8 flex flex-col md:flex-row items-start gap-8">
              <div className="flex h-20 w-20 items-center justify-center rounded-[2rem] bg-violet-500/10 text-violet-500 shrink-0">
                <CreditCard className="h-10 w-10" />
              </div>
              <div className="flex-1 space-y-2">
                <div className="flex items-center gap-2">
                  <h3 className="text-lg font-bold">Standard Platform Plan</h3>
                  <span className="bg-violet-500/10 text-violet-500 text-[10px] font-black px-2 py-0.5 rounded uppercase tracking-tighter">Active</span>
                </div>
                <p className="text-sm text-muted-foreground max-w-lg">
                  You are currently on the Standard plan. This includes up to 50 models, 10M predictions/mo, and unlimited LLM logs.
                </p>
                <div className="pt-4">
                   <button className="rounded-xl border border-border px-4 py-2 text-xs font-bold uppercase tracking-wider hover:bg-muted transition-colors">Manage Subscription</button>
                </div>
              </div>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="apikeys" className="mt-0">
          <APIKeysSettings />
        </TabsContent>

        <TabsContent value="webhooks" className="mt-0">
          <WebhooksSettings />
        </TabsContent>

        <TabsContent value="notifications" className="mt-0">
          <NotificationsSettings />
        </TabsContent>
      </Tabs>
    </div>
  )
}
