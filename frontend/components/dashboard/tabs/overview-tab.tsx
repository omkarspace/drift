"use client"

import { Gauge, Zap, MessageSquare, ArrowUpRight } from "lucide-react"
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
    <div className="space-y-5 animate-fade-in-up">
      <OnboardingChecklist />

      {/* Metric cards grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <MetricCard
          title="Mirror Differential"
          value={metrics.mirrorDifferential}
          description="Overall mirror fidelity score"
          thresholds={{ warning: 0.3, critical: 0.6 }}
          isLoading={metricsLoading}
          icon={<span className="text-sm">🪞</span>}
        />
        <MetricCard
          title="Prediction Reflection"
          value={metrics.predictionReflection}
          description="Shift in model reflections"
          thresholds={{ warning: 0.3, critical: 0.6 }}
          isLoading={metricsLoading}
          icon={<span className="text-sm">📊</span>}
        />
        <MetricCard
          title="Mirror Accuracy"
          value={metrics.accuracy}
          description="Current rolling accuracy"
          thresholds={{ warning: 0.7, critical: 0.85 }}
          isLoading={metricsLoading}
          icon={<span className="text-sm">🎯</span>}
        />
        <MetricCard
          title="Mirror Health"
          value={metrics.dataQuality}
          description="Data completeness index"
          thresholds={{ warning: 0.9, critical: 0.98 }}
          inverse
          isLoading={metricsLoading}
          icon={<span className="text-sm">💚</span>}
        />
      </div>

      {/* Two-column layout */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="space-y-4">
          <ModelHealthScore modelId={selectedModel} />
          <RecommendationPanel modelId={selectedModel} />
        </div>
        
        <div className="rounded-2xl border border-border/30 bg-card/40 backdrop-blur-sm overflow-hidden flex flex-col h-full min-h-[500px]">
          {/* AI Header */}
          <div className="p-4 border-b border-border/20 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-violet-500/15 to-purple-500/15">
                <MessageSquare className="w-4 h-4 text-violet-400" />
              </div>
              <div>
                <h3 className="font-bold text-sm tracking-tight">Darpan Intelligence</h3>
                <p className="text-[10px] text-muted-foreground/40">AI-powered model insights</p>
              </div>
            </div>
            <div className="flex items-center gap-1 rounded-full bg-violet-500/10 border border-violet-500/15 px-2 py-0.5 text-[9px] font-bold text-violet-400">
              <Zap className="h-2.5 w-2.5" />
              AI
            </div>
          </div>
          <AIAssistant />
        </div>
      </div>
    </div>
  )
}
