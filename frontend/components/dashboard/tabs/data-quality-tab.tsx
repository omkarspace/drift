"use client"

import { Activity, PieChart, Layers, BarChart } from "lucide-react"
import { ReflectionChart } from "@/components/charts/ReflectionChart"
import { METRICS } from "@/lib/prometheus"
import dynamic from "next/dynamic"
import { Suspense } from "react"

const SliceDashboard = dynamic(() => import("@/components/dashboard/SliceDashboard").then(m => m.SliceDashboard), { ssr: false })
const PredictionDistribution = dynamic(() => import("@/components/predictions/PredictionDistribution").then(m => m.PredictionDistribution), { ssr: false })
const FeatureAttributionChart = dynamic(() => import("@/components/charts/FeatureAttributionChart").then(m => m.FeatureAttributionChart), { ssr: false })

function LoadingSkeleton({ height = "300px" }: { height?: string }) {
  return (
    <div className="rounded-xl bg-muted/10 animate-pulse" style={{ height }} />
  )
}

function SectionCard({ icon: Icon, title, subtitle, color, children }: {
  icon: any; title: string; subtitle: string; color: string; children: React.ReactNode
}) {
  return (
    <div className="rounded-2xl border border-border/30 bg-card/40 backdrop-blur-sm p-5">
      <div className="flex items-center gap-2.5 mb-5">
        <div className={`flex h-8 w-8 items-center justify-center rounded-lg ${color}`}>
          <Icon className="w-4 h-4" />
        </div>
        <div>
          <h3 className="font-bold text-sm tracking-tight">{title}</h3>
          <p className="text-[10px] text-muted-foreground/40">{subtitle}</p>
        </div>
      </div>
      {children}
    </div>
  )
}

interface DataQualityTabProps {
  timeRange: string
  selectedModel: string
}

export function DataQualityTab({ timeRange, selectedModel }: DataQualityTabProps) {
  return (
    <div className="space-y-5 animate-fade-in-up">
      {/* Feature Reflection Grid */}
      <div className="space-y-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-500/10">
            <Activity className="w-4 h-4 text-indigo-400" />
          </div>
          <div>
            <h3 className="font-bold text-sm tracking-tight">Mirror Differential Analysis</h3>
            <p className="text-[10px] text-muted-foreground/40">Feature-level drift detection</p>
          </div>
        </div>
        
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <ReflectionChart 
            title="Mirror Differential Trend" 
            metric="mirror_differential" 
            thresholds={{ warning: 0.3, critical: 0.5 }}
          />
          <ReflectionChart
            title="Sepal Width"
            metric={METRICS.mirrorDifferential}
            feature="sepal_width"
            thresholds={{ warning: 0.3, critical: 0.5 }}
          />
          <ReflectionChart
            title="Petal Length"
            metric={METRICS.mirrorDifferential}
            feature="petal_length"
            thresholds={{ warning: 0.3, critical: 0.5 }}
          />
          <ReflectionChart
            title="Petal Width"
            metric={METRICS.mirrorDifferential}
            feature="petal_width"
            thresholds={{ warning: 0.3, critical: 0.5 }}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <SectionCard
          icon={PieChart}
          title="Prediction Distribution"
          subtitle="Class balance analysis"
          color="bg-emerald-500/10 text-emerald-400"
        >
          <Suspense fallback={<LoadingSkeleton />}>
            <PredictionDistribution />
          </Suspense>
        </SectionCard>

        <SectionCard
          icon={Layers}
          title="Feature Attribution (SHAP)"
          subtitle="Model explainability"
          color="bg-amber-500/10 text-amber-400"
        >
          <Suspense fallback={<LoadingSkeleton />}>
            <FeatureAttributionChart />
          </Suspense>
        </SectionCard>
      </div>

      <div className="space-y-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-cyan-500/10">
            <BarChart className="w-4 h-4 text-cyan-400" />
          </div>
          <div>
            <h3 className="font-bold text-sm tracking-tight">Slice Fairness & Monitoring</h3>
            <p className="text-[10px] text-muted-foreground/40">Subgroup performance analysis</p>
          </div>
        </div>
        <Suspense fallback={<LoadingSkeleton height="400px" />}>
          <SliceDashboard timeRange={timeRange} />
        </Suspense>
      </div>
    </div>
  )
}
