"use client"

import { Activity, PieChart, Layers, BarChart } from "lucide-react"
import { DriftChart } from "@/components/charts/DriftChart"
import { METRICS } from "@/lib/prometheus"
import dynamic from "next/dynamic"
import { Suspense } from "react"

const SliceDashboard = dynamic(() => import("@/components/dashboard/SliceDashboard").then(m => m.SliceDashboard), { ssr: false })
const PredictionDistribution = dynamic(() => import("@/components/predictions/PredictionDistribution").then(m => m.PredictionDistribution), { ssr: false })
const FeatureAttributionChart = dynamic(() => import("@/components/charts/FeatureAttributionChart").then(m => m.FeatureAttributionChart), { ssr: false })

interface DataQualityTabProps {
  timeRange: string
  selectedModel: string
}

export function DataQualityTab({ timeRange, selectedModel }: DataQualityTabProps) {
  return (
    <div className="space-y-8 animate-fade-in-up">
      {/* Feature Drift Grid */}
      <div className="space-y-4">
        <div className="flex items-center gap-2 text-primary">
          <Activity className="w-5 h-5" />
          <h3 className="font-bold">Feature Drift Analysis</h3>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <DriftChart
            title="Sepal Length"
            metric={METRICS.dataDrift}
            feature="sepal_length"
            thresholds={{ warning: 0.3, critical: 0.5 }}
          />
          <DriftChart
            title="Sepal Width"
            metric={METRICS.dataDrift}
            feature="sepal_width"
            thresholds={{ warning: 0.3, critical: 0.5 }}
          />
          <DriftChart
            title="Petal Length"
            metric={METRICS.dataDrift}
            feature="petal_length"
            thresholds={{ warning: 0.3, critical: 0.5 }}
          />
          <DriftChart
            title="Petal Width"
            metric={METRICS.dataDrift}
            feature="petal_width"
            thresholds={{ warning: 0.3, critical: 0.5 }}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="glass-strong rounded-2xl border border-border/30 p-6">
          <div className="flex items-center gap-2 mb-6 text-emerald-500">
            <PieChart className="w-5 h-5" />
            <h3 className="font-bold">Prediction Distribution</h3>
          </div>
          <Suspense fallback={<div className="h-[300px] bg-muted animate-pulse rounded-xl" />}>
            <PredictionDistribution />
          </Suspense>
        </div>

        <div className="glass-strong rounded-2xl border border-border/30 p-6">
          <div className="flex items-center gap-2 mb-6 text-amber-500">
            <Layers className="w-5 h-5" />
            <h3 className="font-bold">Feature Attribution (SHAP)</h3>
          </div>
          <Suspense fallback={<div className="h-[300px] bg-muted animate-pulse rounded-xl" />}>
            <FeatureAttributionChart />
          </Suspense>
        </div>
      </div>

      <div className="space-y-4">
        <div className="flex items-center gap-2 text-primary">
          <BarChart className="w-5 h-5" />
          <h3 className="font-bold">Slice Fairness & Monitoring</h3>
        </div>
        <Suspense fallback={<div className="h-[400px] bg-muted animate-pulse rounded-xl" />}>
          <SliceDashboard timeRange={timeRange} />
        </Suspense>
      </div>
    </div>
  )
}
