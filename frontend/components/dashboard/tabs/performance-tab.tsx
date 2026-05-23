"use client"

import { TrendingUp, BarChart3, Binary } from "lucide-react"
import { MetricCard } from "@/components/dashboard/MetricCard"
import { ConfusionMatrix } from "@/components/charts/ConfusionMatrix"
import dynamic from "next/dynamic"

const ABTestDashboard = dynamic(() => import("@/components/models/ABTestDashboard").then(m => m.ABTestDashboard), { ssr: false })

interface PerformanceTabProps {
  metrics: any
  metricsLoading: boolean
  selectedModel: string
}

export function PerformanceTab({ metrics, metricsLoading, selectedModel }: PerformanceTabProps) {
  return (
    <div className="space-y-5 animate-fade-in-up">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <MetricCard
          title="Precision"
          value={metrics.precision}
          description="Model precision score"
          thresholds={{ warning: 0.6, critical: 0.8 }}
          isLoading={metricsLoading}
          icon={<span className="text-sm">🎯</span>}
        />
        <MetricCard
          title="Recall"
          value={metrics.recall}
          description="Model recall score"
          thresholds={{ warning: 0.6, critical: 0.8 }}
          isLoading={metricsLoading}
          icon={<span className="text-sm">🔍</span>}
        />
        <MetricCard
          title="F1 Score"
          value={metrics.f1}
          description="Harmonic mean"
          thresholds={{ warning: 0.6, critical: 0.8 }}
          isLoading={metricsLoading}
          icon={<span className="text-sm">⚡</span>}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-2xl border border-border/30 bg-card/40 backdrop-blur-sm p-5">
          <div className="flex items-center gap-2.5 mb-5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-destructive/10">
              <Binary className="w-4 h-4 text-destructive" />
            </div>
            <div>
              <h3 className="font-bold text-sm tracking-tight">Error Analysis</h3>
              <p className="text-[10px] text-muted-foreground/40">Confusion matrix breakdown</p>
            </div>
          </div>
          <ConfusionMatrix title="Classification Confusion Matrix" modelId={selectedModel} />
        </div>
        
        <div className="rounded-2xl border border-border/30 bg-card/40 backdrop-blur-sm p-5">
          <div className="flex items-center gap-2.5 mb-5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-violet-500/10">
              <BarChart3 className="w-4 h-4 text-primary" />
            </div>
            <div>
              <h3 className="font-bold text-sm tracking-tight">A/B Experiments</h3>
              <p className="text-[10px] text-muted-foreground/40">Model variant comparison</p>
            </div>
          </div>
          <ABTestDashboard />
        </div>
      </div>
    </div>
  )
}
