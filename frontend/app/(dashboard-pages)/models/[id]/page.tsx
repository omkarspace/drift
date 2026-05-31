"use client"

import { use } from "react"
import { useRouter } from "next/navigation"
import {
  ArrowLeft,
  Activity,
  Clock,
  TrendingUp,
  Zap,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Brain,
} from "lucide-react"
import { MirrorRing } from "@/components/dashboard/MirrorRing"
import { DashboardTabs, DashboardTab } from "@/components/dashboard/DashboardTabs"
import { MetricCard } from "@/components/dashboard/MetricCard"
import { useModelDetail } from "@/hooks/use-model-detail"
import { cn } from "@/lib/utils"

export default function ModelDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const router = useRouter()
  const { data: model, isLoading, error } = useModelDetail(id)

  const tabs: DashboardTab[] = [
    { id: "overview", label: "Overview" },
    { id: "drift", label: "Drift" },
    { id: "health", label: "Health" },
    { id: "config", label: "Configuration" },
  ]

  if (isLoading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-6 w-24 bg-white/5 rounded" />
        <div className="glass rounded-xl p-6 space-y-4">
          <div className="h-8 w-48 bg-white/5 rounded" />
          <div className="h-4 w-32 bg-white/5 rounded" />
          <div className="grid grid-cols-4 gap-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-24 bg-white/5 rounded-xl" />
            ))}
          </div>
        </div>
      </div>
    )
  }

  if (error || !model) {
    return (
      <div className="glass rounded-xl p-6 text-center">
        <AlertTriangle className="h-12 w-12 mx-auto mb-4 text-rose-400" />
        <h2 className="text-lg font-semibold text-white mb-2">Model not found</h2>
        <p className="text-sm text-zinc-400 mb-4">{error || "Could not load model details"}</p>
        <button
          onClick={() => router.push("/models")}
          className="text-emerald-400 hover:text-emerald-300 transition-colors"
        >
          &larr; Back to models
        </button>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Back */}
      <button
        onClick={() => router.push("/models")}
        className="flex items-center gap-2 text-sm text-zinc-400 hover:text-white transition-colors"
      >
        <ArrowLeft className="h-4 w-4" />
        All models
      </button>

      {/* Hero */}
      <div className="glass rounded-2xl p-6 relative overflow-hidden">
        <div className="gradient-orb w-64 h-64 bg-emerald-400/5 top-[-80px] left-[-80px]" />
        <div className="relative z-10">
          <div className="flex items-start justify-between mb-6">
            <div className="flex items-center gap-4">
              <div className="relative">
                <MirrorRing score={0.85} size="lg" />
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className="text-3xl font-bold text-white">85</span>
                </div>
              </div>
              <div>
                <h1 className="text-2xl font-bold text-white">{model.name}</h1>
                <p className="text-sm text-zinc-400 mt-1">v{model.version} &bull; {model.status}</p>
              </div>
            </div>
            <span className={cn(
              "px-3 py-1 rounded-full text-xs font-medium border",
              model.status === "active" ? "bg-emerald-400/20 text-emerald-400 border-emerald-400/30" :
              "bg-amber-400/20 text-amber-400 border-amber-400/30"
            )}>
              {model.status}
            </span>
          </div>

          {/* Vitals */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <MetricCard title="Latency" value={0.045} unit="ms" thresholds={{ warning: 0.1, critical: 0.05 }} />
            <MetricCard title="Error Rate" value={0.01} unit="%" thresholds={{ warning: 0.05, critical: 0.02 }} inverse />
            <MetricCard title="Uptime" value={0.999} unit="%" thresholds={{ warning: 0.95, critical: 0.99 }} />
            <MetricCard title="Throughput" value={0.85} unit="req/s" thresholds={{ warning: 0.5, critical: 0.3 }} />
          </div>
        </div>
      </div>

      {/* Tabs */}
      <DashboardTabs tabs={tabs} defaultTab="overview">
        {(activeTab) => (
          <div className="min-h-[300px]">
            {activeTab === "overview" && (
              <div className="glass rounded-xl p-6">
                <h3 className="text-lg font-semibold text-white mb-4">Performance Overview</h3>
                <p className="text-sm text-zinc-400">
                  Performance metrics and prediction activity will display here.
                </p>
              </div>
            )}
            {activeTab === "drift" && (
              <div className="glass rounded-xl p-6">
                <h3 className="text-lg font-semibold text-white mb-4">Drift Analysis</h3>
                <p className="text-sm text-zinc-400">
                  Per-feature drift breakdown and timeline will display here.
                </p>
              </div>
            )}
            {activeTab === "health" && (
              <div className="glass rounded-xl p-6">
                <h3 className="text-lg font-semibold text-white mb-4">Component Health</h3>
                <p className="text-sm text-zinc-400">
                  Component-level health, latency, and error breakdown will display here.
                </p>
              </div>
            )}
            {activeTab === "config" && (
              <div className="glass rounded-xl p-6">
                <h3 className="text-lg font-semibold text-white mb-4">Configuration</h3>
                <div className="space-y-3">
                  {[
                    { label: "Model ID", value: model.id },
                    { label: "Version", value: model.version },
                    { label: "Status", value: model.status },
                    { label: "Registered", value: "N/A" },
                  ].map((item) => (
                    <div key={item.label} className="flex justify-between py-2 border-b border-white/5">
                      <span className="text-sm text-zinc-400">{item.label}</span>
                      <span className="text-sm text-white">{item.value}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </DashboardTabs>
    </div>
  )
}
