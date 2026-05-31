"use client"

import { useState } from "react"
import {
  Settings,
  Users,
  Database,
  Shield,
  Activity,
  TrendingUp,
  AlertCircle,
  CheckCircle2,
  XCircle,
  BarChart3,
  Clock,
} from "lucide-react"
import { cn } from "@/lib/utils"

interface AdminStat {
  label: string
  value: string | number
  change?: string
  trend?: "up" | "down" | "stable"
}

interface SystemInfo {
  api: "healthy" | "degraded" | "unhealthy"
  database: "healthy" | "degraded" | "unhealthy"
  redis: "healthy" | "degraded" | "unhealthy"
  celery: "healthy" | "degraded" | "unhealthy"
}

const stats: AdminStat[] = [
  { label: "Total Requests", value: "1.2M", change: "+12%", trend: "up" },
  { label: "Avg Response Time", value: "45ms", change: "-5%", trend: "down" },
  { label: "Error Rate", value: "0.02%", change: "-0.01%", trend: "down" },
  { label: "Active Users", value: "847", change: "+8%", trend: "up" },
]

const systemStatus: SystemInfo = {
  api: "healthy",
  database: "healthy",
  redis: "healthy",
  celery: "healthy",
}

const recentActivity = [
  { action: "Model created", user: "admin@company.com", time: "2 min ago" },
  { action: "API key rotated", user: "dev@company.com", time: "15 min ago" },
  { action: "Alert acknowledged", user: "ops@company.com", time: "1 hour ago" },
  { action: "Webhook triggered", user: "system", time: "2 hours ago" },
]

export default function AdminPage() {
  const [activeTab, setActiveTab] = useState<"overview" | "users" | "system" | "security">("overview")

  const getStatusDot = (status: string) => {
    switch (status) {
      case "healthy": return <span className="h-2.5 w-2.5 rounded-full bg-emerald-400 shadow-[0_0_6px_rgba(52,211,153,0.5)]" />
      case "degraded": return <span className="h-2.5 w-2.5 rounded-full bg-amber-400 shadow-[0_0_6px_rgba(251,191,36,0.5)]" />
      case "unhealthy": return <span className="h-2.5 w-2.5 rounded-full bg-rose-500 shadow-[0_0_6px_rgba(244,63,94,0.5)]" />
    }
  }

  const TrendArrow = ({ trend }: { trend?: "up" | "down" | "stable" }) => {
    if (trend === "up") return <TrendingUp className="h-3.5 w-3.5 text-emerald-400" />
    if (trend === "down") return <TrendingUp className="h-3.5 w-3.5 text-rose-400 rotate-180" />
    return null
  }

  const tabs = [
    { id: "overview", label: "Overview", icon: BarChart3 },
    { id: "users", label: "Users & Roles", icon: Users },
    { id: "system", label: "System", icon: Database },
    { id: "security", label: "Security", icon: Shield },
  ]

  return (
    <div className="space-y-6">
      {/* Hero Header */}
      <div className="glass rounded-xl p-6 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-emerald-500/10 via-transparent to-amber-500/5" />
        <div className="relative">
          <h1 className="text-2xl font-bold text-white">Admin Dashboard</h1>
          <p className="text-white/60">Manage platform settings and monitoring</p>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {stats.map((stat) => (
          <div key={stat.label} className="glass rounded-xl p-5">
            <p className="text-sm text-white/60">{stat.label}</p>
            <div className="flex items-end gap-2 mt-1">
              <span className="text-2xl font-bold text-white">{stat.value}</span>
              {stat.change && (
                <div className={cn(
                  "flex items-center gap-0.5 text-sm",
                  stat.trend === "up" ? "text-emerald-400" : "text-rose-400"
                )}>
                  <TrendArrow trend={stat.trend} />
                  <span>{stat.change}</span>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="flex gap-1 p-1 glass rounded-xl w-fit">
        {tabs.map((tab) => {
          const Icon = tab.icon
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={cn(
                "flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all",
                activeTab === tab.id
                  ? "bg-white/10 text-white shadow-sm"
                  : "text-white/50 hover:text-white hover:bg-white/5"
              )}
            >
              <Icon className="h-4 w-4" />
              {tab.label}
            </button>
          )
        })}
      </div>

      {/* Tab Content */}
      {activeTab === "overview" && (
        <div className="grid md:grid-cols-2 gap-6">
          {/* System Status */}
          <div className="glass rounded-xl p-6">
            <h3 className="font-semibold text-white mb-4 flex items-center gap-2">
              <Activity className="h-4 w-4 text-emerald-400" />
              System Status
            </h3>
            <div className="space-y-3">
              {Object.entries(systemStatus).map(([service, status]) => (
                <div key={service} className="flex items-center justify-between py-2 px-3 glass rounded-lg">
                  <span className="capitalize text-sm text-white/80">{service}</span>
                  <div className="flex items-center gap-2">
                    {getStatusDot(status)}
                    <span className="text-sm capitalize text-white/50">{status}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Recent Activity */}
          <div className="glass rounded-xl p-6">
            <h3 className="font-semibold text-white mb-4 flex items-center gap-2">
              <Clock className="h-4 w-4 text-emerald-400" />
              Recent Activity
            </h3>
            <div className="space-y-3">
              {recentActivity.map((activity, i) => (
                <div key={i} className="flex items-center justify-between text-sm py-2 px-3 glass rounded-lg">
                  <div>
                    <span className="text-white/80">{activity.action}</span>
                    <span className="text-white/40"> by {activity.user}</span>
                  </div>
                  <span className="text-white/40">{activity.time}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {activeTab === "users" && (
        <div className="glass rounded-xl p-6">
          <h3 className="font-semibold text-white mb-4">Users & Roles</h3>
          <div className="text-center py-8 text-white/40">
            <Users className="h-12 w-12 mx-auto mb-4 opacity-30" />
            <p>Workspace management coming in Phase 3</p>
          </div>
        </div>
      )}

      {activeTab === "system" && (
        <div className="space-y-6">
          <div className="glass rounded-xl p-6">
            <h3 className="font-semibold text-white mb-4">Database</h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div>
                <p className="text-sm text-white/60">Connections</p>
                <p className="text-xl font-bold text-white">12/100</p>
              </div>
              <div>
                <p className="text-sm text-white/60">Storage</p>
                <p className="text-xl font-bold text-white">2.4 GB</p>
              </div>
              <div>
                <p className="text-sm text-white/60">Tables</p>
                <p className="text-xl font-bold text-white">8</p>
              </div>
              <div>
                <p className="text-sm text-white/60">Last Backup</p>
                <p className="text-xl font-bold text-white">2h ago</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === "security" && (
        <div className="space-y-6">
          <div className="glass rounded-xl p-6">
            <h3 className="font-semibold text-white mb-4">Security Settings</h3>
            <div className="space-y-4">
              <div className="flex items-center justify-between py-3 px-4 glass rounded-lg">
                <div>
                  <p className="font-medium text-white">Two-Factor Authentication</p>
                  <p className="text-sm text-white/60">Require 2FA for all admins</p>
                </div>
                <button className="w-12 h-6 rounded-full bg-emerald-500 relative">
                  <div className="h-5 w-5 rounded-full bg-white translate-x-6 absolute top-0.5 transition-transform" />
                </button>
              </div>
              <div className="flex items-center justify-between py-3 px-4 glass rounded-lg">
                <div>
                  <p className="font-medium text-white">API Key Expiration</p>
                  <p className="text-sm text-white/60">Auto-expire keys after 90 days</p>
                </div>
                <button className="w-12 h-6 rounded-full bg-emerald-500 relative">
                  <div className="h-5 w-5 rounded-full bg-white translate-x-6 absolute top-0.5 transition-transform" />
                </button>
              </div>
              <div className="flex items-center justify-between py-3 px-4 glass rounded-lg">
                <div>
                  <p className="font-medium text-white">Audit Logging</p>
                  <p className="text-sm text-white/60">Log all admin actions</p>
                </div>
                <button className="w-12 h-6 rounded-full bg-emerald-500 relative">
                  <div className="h-5 w-5 rounded-full bg-white translate-x-6 absolute top-0.5 transition-transform" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
