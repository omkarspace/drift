"use client"

import React from "react"
import { useRouter } from "next/navigation"
import {
  Search,
  Activity,
  TrendingUp,
  AlertTriangle,
  Zap,
  Play,
  Database,
  Shield,
  ChevronRight,
  Cpu,
  BarChart3,
} from "lucide-react"
import { RoleGuard } from "@/components/RoleGuard"
import { fetchJson } from "@/utils/api"
import Chart from "@/components/Chart"
import { cn } from "@/lib/utils"

const metricCards = [
  { metric: "darpan_mirror_differential", title: "Mirror Differential", icon: Activity, color: "#22d3ee" },
  { metric: "darpan_accuracy", title: "Accuracy", icon: TrendingUp, color: "#a78bfa" },
  { metric: "darpan_precision", title: "Precision", icon: BarChart3, color: "#34d399" },
  { metric: "darpan_recall", title: "Recall", icon: Shield, color: "#f472b6" },
]

const quickLinks = [
  { href: "/drift", label: "Drift Analysis", icon: AlertTriangle, desc: "View drift detection" },
  { href: "/remediation", label: "Remediation", icon: Zap, desc: "Trigger auto-rollback" },
  { href: "/datasets", label: "Datasets", icon: Database, desc: "View data lineage" },
  { href: "/governance", label: "Governance", icon: Shield, desc: "Audit & compliance" },
]

export default function ObservabilityHub() {
  const [q, setQ] = React.useState("")
  const [role, setRole] = React.useState("admin")
  const [retrainStatus, setRetrainStatus] = React.useState("idle")
  const router = useRouter()

  const startRetrain = async () => {
    setRetrainStatus("starting")
    try {
      const payload = { model_id: "sample-model", trigger: "manual", reason: "UI patch" }
      const res = await fetchJson("/remediate/retrain", {
        method: "POST",
        headers: { "X-User-Role": role, "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })
      const pipelineId = (res && (res as any).pipeline_id) || ""
      setRetrainStatus(`started${pipelineId ? `: ${pipelineId}` : ""}`)
    } catch {
      setRetrainStatus("failed")
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="glass rounded-2xl p-6 relative overflow-hidden">
        <div className="gradient-orb w-72 h-72 bg-emerald-400/5 top-[-100px] right-[-100px]" />
        <div className="relative z-10">
          <h1 className="text-2xl font-bold text-white mb-1 flex items-center gap-2">
            <Activity className="w-6 h-6 text-emerald-400" />
            Reflection Hub
          </h1>
          <p className="text-sm text-zinc-400 mb-5">
            Real-time model observability and drift detection
          </p>

          {/* Search */}
          <div className="relative max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
            <input
              type="text"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search drift, health, or profiling..."
              className="w-full pl-10 pr-4 py-2.5 rounded-lg bg-white/5 border border-white/10 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-emerald-400/50"
            />
          </div>

          {/* Role selector */}
          <div className="flex items-center gap-2 mt-4">
            <span className="text-sm text-zinc-500">Role:</span>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className="bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-xs text-zinc-400 focus:outline-none focus:ring-2 focus:ring-emerald-400/50"
            >
              <option value="admin">admin</option>
              <option value="data_scientist">data_scientist</option>
              <option value="ops">ops</option>
              <option value="ml_engineer">ml_engineer</option>
            </select>
          </div>
        </div>
      </div>

      {/* Quick Links */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {quickLinks.map((link) => {
          const Icon = link.icon
          return (
            <button
              key={link.href}
              onClick={() => router.push(link.href)}
              className="glass rounded-xl p-4 text-left glass-hover group"
            >
              <Icon className="w-5 h-5 text-zinc-400 mb-2 group-hover:text-emerald-400 transition-colors" />
              <p className="font-medium text-sm text-white">{link.label}</p>
              <p className="text-xs text-zinc-500">{link.desc}</p>
              <ChevronRight className="absolute bottom-4 right-4 w-4 h-4 text-zinc-500 group-hover:text-white group-hover:translate-x-1 transition-all" />
            </button>
          )
        })}
      </div>

      {/* Metric Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {metricCards.map((card) => {
          const Icon = card.icon
          return (
            <RoleGuard
              key={card.metric}
              allowed={["admin", "ops", "ml_engineer", "data_scientist"]}
              role={role}
            >
              <div className="glass rounded-xl p-5">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <div
                      className="w-10 h-10 rounded-xl flex items-center justify-center"
                      style={{ backgroundColor: `${card.color}15` }}
                    >
                      <Icon className="w-5 h-5" style={{ color: card.color }} />
                    </div>
                    <span className="font-medium text-white">{card.title}</span>
                  </div>
                </div>
                <div style={{ height: 140 }}>
                  <Chart
                    height={140}
                    metric={card.metric}
                    color={card.color}
                    duration="1h"
                  />
                </div>
              </div>
            </RoleGuard>
          )
        })}
      </div>

      {/* Remediation */}
      <RoleGuard allowed={["admin", "ml_engineer"]} role={role}>
        <div className="glass rounded-xl p-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-400/10 border border-emerald-400/20 flex items-center justify-center">
                <Zap className="w-5 h-5 text-emerald-400" />
              </div>
              <div>
                <h3 className="font-medium text-white">Remediation Center</h3>
                <p className="text-sm text-zinc-500">Trigger model retraining or rollback</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <span className={cn(
                "text-sm",
                retrainStatus === "failed" ? "text-rose-400" :
                retrainStatus.startsWith("started") ? "text-emerald-400" :
                "text-zinc-500"
              )}>
                {retrainStatus}
              </span>
              <button
                onClick={startRetrain}
                disabled={retrainStatus === "starting"}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-400 to-emerald-500 text-zinc-950 font-medium text-sm hover:from-emerald-300 hover:to-emerald-400 transition-all disabled:opacity-50"
              >
                <Play className="w-4 h-4" />
                Start Retraining
              </button>
            </div>
          </div>
        </div>
      </RoleGuard>
    </div>
  )
}
