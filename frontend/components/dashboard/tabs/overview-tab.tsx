"use client"

import { Gauge, Zap, MessageSquare } from "lucide-react"
import { MetricCard } from "@/components/dashboard/MetricCard"
import { ModelHealthScore } from "@/components/dashboard/ModelHealthScore"
import { RecommendationPanel } from "@/components/alerts/RecommendationPanel"
import { AIAssistant } from "@/components/AIAssistant"
import { OnboardingChecklist } from "@/components/dashboard/onboarding-checklist"

interface OverviewTabProps {
  metrics: any
  metricsLoading: boolean
  selectedModel: string
}

export function OverviewTab({ metrics, metricsLoading, selectedModel }: OverviewTabProps) {
  return (
    <div className="space-y-6 animate-fade-in-up">
      <OnboardingChecklist />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard
          title="Data Drift"
          value={metrics.dataDrift}
          description="Overall data drift score"
          thresholds={{ warning: 0.3, critical: 0.6 }}
          isLoading={metricsLoading}
        />
        <MetricCard
          title="Prediction Drift"
          value={metrics.predictionDrift}
          description="Drift in predictions"
          thresholds={{ warning: 0.3, critical: 0.6 }}
          isLoading={metricsLoading}
        />
        <MetricCard
          title="Model Accuracy"
          value={metrics.accuracy}
          description="Current rolling accuracy"
          thresholds={{ warning: 0.7, critical: 0.85 }}
          isLoading={metricsLoading}
        />
        <MetricCard
          title="Data Quality"
          value={metrics.dataQuality}
          description="Missing values ratio"
          thresholds={{ warning: 0.9, critical: 0.98 }}
          inverse
          isLoading={metricsLoading}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="space-y-6">
          <ModelHealthScore modelId={selectedModel} />
          <RecommendationPanel modelId={selectedModel} />
        </div>
        <div className="glass-strong rounded-2xl border border-border/30 overflow-hidden flex flex-col h-full min-h-[500px]">
          <div className="p-4 border-b border-border/30 bg-muted/20 flex items-center gap-2">
            <MessageSquare className="w-4 h-4 text-primary" />
            <h3 className="font-bold text-sm">Drift Intelligence AI</h3>
          </div>
          <AIAssistant />
        </div>
      </div>
    </div>
  )
}
