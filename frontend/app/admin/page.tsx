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
  Clock
} from "lucide-react"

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
  celery: "healthy"
}

const recentActivity = [
  { action: "Model created", user: "admin@company.com", time: "2 min ago" },
  { action: "API key rotated", user: "dev@company.com", time: "15 min ago" },
  { action: "Alert acknowledged", user: "ops@company.com", time: "1 hour ago" },
  { action: "Webhook triggered", user: "system", time: "2 hours ago" },
]

export default function AdminPage() {
  const [activeTab, setActiveTab] = useState<"overview" | "users" | "system" | "security">("overview")

  const getStatusIcon = (status: string) => {
    switch(status) {
      case "healthy": return <CheckCircle2 className="h-5 w-5 text-foreground" />
      case "degraded": return <AlertCircle className="h-5 w-5 text-muted-foreground" />
      case "unhealthy": return <XCircle className="h-5 w-5 text-destructive" />
    }
  }

  const tabs = [
    { id: "overview", label: "Overview", icon: BarChart3 },
    { id: "users", label: "Users & Roles", icon: Users },
    { id: "system", label: "System", icon: Database },
    { id: "security", label: "Security", icon: Shield },
  ]

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Admin Dashboard</h1>
          <p className="text-muted-foreground">Manage platform settings and monitoring</p>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {stats.map((stat) => (
          <div key={stat.label} className="p-4 rounded-xl border border-border bg-card/50">
            <p className="text-sm text-muted-foreground">{stat.label}</p>
            <div className="flex items-end gap-2 mt-1">
              <span className="text-2xl font-bold">{stat.value}</span>
              {stat.change && (
                <span className={`text-sm ${stat.trend === "up" ? "text-foreground" : "text-destructive"}`}>
                  {stat.change}
                </span>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="flex gap-1 p-1 bg-muted/50 rounded-lg w-fit">
        {tabs.map((tab) => {
          const Icon = tab.icon
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                activeTab === tab.id 
                  ? "bg-background text-foreground shadow-sm" 
                  : "text-muted-foreground hover:text-foreground"
              }`}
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
          <div className="p-6 rounded-xl border border-border bg-card/50">
            <h3 className="font-semibold mb-4 flex items-center gap-2">
              <Activity className="h-4 w-4" />
              System Status
            </h3>
            <div className="space-y-3">
              {Object.entries(systemStatus).map(([service, status]) => (
                <div key={service} className="flex items-center justify-between">
                  <span className="capitalize text-sm">{service}</span>
                  <div className="flex items-center gap-2">
                    {getStatusIcon(status)}
                    <span className="text-sm capitalize text-muted-foreground">{status}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Recent Activity */}
          <div className="p-6 rounded-xl border border-border bg-card/50">
            <h3 className="font-semibold mb-4 flex items-center gap-2">
              <Clock className="h-4 w-4" />
              Recent Activity
            </h3>
            <div className="space-y-3">
              {recentActivity.map((activity, i) => (
                <div key={i} className="flex items-center justify-between text-sm">
                  <div>
                    <span>{activity.action}</span>
                    <span className="text-muted-foreground"> by {activity.user}</span>
                  </div>
                  <span className="text-muted-foreground">{activity.time}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {activeTab === "users" && (
        <div className="p-6 rounded-xl border border-border bg-card/50">
          <h3 className="font-semibold mb-4">Users & Roles</h3>
          <div className="text-center py-8 text-muted-foreground">
            <Users className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p>Workspace management coming in Phase 3</p>
          </div>
        </div>
      )}

      {activeTab === "system" && (
        <div className="space-y-6">
          <div className="p-6 rounded-xl border border-border bg-card/50">
            <h3 className="font-semibold mb-4">Database</h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div>
                <p className="text-sm text-muted-foreground">Connections</p>
                <p className="text-xl font-bold">12/100</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Storage</p>
                <p className="text-xl font-bold">2.4 GB</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Tables</p>
                <p className="text-xl font-bold">8</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Last Backup</p>
                <p className="text-xl font-bold">2h ago</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === "security" && (
        <div className="space-y-6">
          <div className="p-6 rounded-xl border border-border bg-card/50">
            <h3 className="font-semibold mb-4">Security Settings</h3>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">Two-Factor Authentication</p>
                  <p className="text-sm text-muted-foreground">Require 2FA for all admins</p>
                </div>
                <button className="w-12 h-6 rounded-full bg-primary">
                  <div className="h-5 w-5 rounded-full bg-background translate-x-6" />
                </button>
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">API Key Expiration</p>
                  <p className="text-sm text-muted-foreground">Auto-expire keys after 90 days</p>
                </div>
                <button className="w-12 h-6 rounded-full bg-primary">
                  <div className="h-5 w-5 rounded-full bg-background translate-x-6" />
                </button>
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">Audit Logging</p>
                  <p className="text-sm text-muted-foreground">Log all admin actions</p>
                </div>
                <button className="w-12 h-6 rounded-full bg-primary">
                  <div className="h-5 w-5 rounded-full bg-background translate-x-6" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}