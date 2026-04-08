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
    <div className="space-y-6 animate-fade-in-up">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <MetricCard
          title="Precision"
          value={metrics.precision}
          description="Model precision score"
          thresholds={{ warning: 0.6, critical: 0.8 }}
          isLoading={metricsLoading}
        />
        <MetricCard
          title="Recall"
          value={metrics.recall}
          description="Model recall score"
          thresholds={{ warning: 0.6, critical: 0.8 }}
          isLoading={metricsLoading}
        />
        <MetricCard
          title="F1 Score"
          value={metrics.f1}
          description="Harmonic mean"
          thresholds={{ warning: 0.6, critical: 0.8 }}
          isLoading={metricsLoading}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="glass-strong rounded-2xl border border-border/30 p-6">
          <div className="flex items-center gap-2 mb-6 text-primary">
            <Binary className="w-5 h-5" />
            <h3 className="font-bold">Error Analysis</h3>
          </div>
          <ConfusionMatrix title="Classification Confusion Matrix" modelId={selectedModel} />
        </div>
        
        <div className="glass-strong rounded-2xl border border-border/30 p-6">
          <div className="flex items-center gap-2 mb-6 text-violet-500">
            <BarChart3 className="w-5 h-5" />
            <h3 className="font-bold">A/B Experiments</h3>
          </div>
          <ABTestDashboard />
        </div>
      </div>
    </div>
  )
}
