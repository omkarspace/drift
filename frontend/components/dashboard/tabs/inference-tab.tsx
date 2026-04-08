"use client"

import { Clock, Terminal, FlaskConical, MousePointer2 } from "lucide-react"
import { DriftChart } from "@/components/charts/DriftChart"
import { PredictionPlayground } from "@/components/predictions/PredictionPlayground"
import { PredictionTester } from "@/components/predictions/PredictionTester"
import dynamic from "next/dynamic"
import { Suspense } from "react"

const CustomMetricsPanel = dynamic(() => import("@/components/dashboard/CustomMetricsPanel").then(m => m.CustomMetricsPanel), { ssr: false })

interface InferenceTabProps {
  modelInfo: any
  selectedModel: string
}

export function InferenceTab({ modelInfo, selectedModel }: InferenceTabProps) {
  const defaultFeatures = ['sepal_length', 'sepal_width', 'petal_length', 'petal_width']
  const defaultClasses = ['setosa', 'versicolor', 'virginica']

  return (
    <div className="space-y-8 animate-fade-in-up">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="space-y-4">
          <div className="flex items-center gap-2 text-primary">
            <FlaskConical className="w-5 h-5" />
            <h3 className="font-bold">Inference Playground</h3>
          </div>
          <PredictionPlayground 
            modelFeatures={modelInfo?.input_features || defaultFeatures}
          />
        </div>

        <div className="space-y-4">
          <div className="flex items-center gap-2 text-violet-500">
            <MousePointer2 className="w-5 h-5" />
            <h3 className="font-bold">Unit Testing</h3>
          </div>
          <PredictionTester 
            modelFeatures={modelInfo?.input_features || defaultFeatures}
            modelClasses={modelInfo?.output_classes || defaultClasses}
          />
        </div>
      </div>

      <div className="space-y-4">
        <div className="flex items-center gap-2 text-emerald-500">
          <Clock className="w-5 h-5" />
          <h3 className="font-bold">API Performance Metrics</h3>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <DriftChart
            title="Request Latency (p50)"
            metric="histogram_quantile(0.50, rate(model_request_latency_seconds_bucket[5m]))"
            thresholds={{ warning: 0.1, critical: 0.5 }}
          />
          <DriftChart
            title="Request Latency (p99)"
            metric="histogram_quantile(0.99, rate(model_request_latency_seconds_bucket[5m]))"
            thresholds={{ warning: 0.5, critical: 1.0 }}
          />
        </div>
      </div>

      <div className="space-y-4">
        <div className="flex items-center gap-2 text-amber-500">
          <Terminal className="w-5 h-5" />
          <h3 className="font-bold">Custom Monitoring Queries</h3>
        </div>
        <Suspense fallback={<div className="h-[300px] bg-muted animate-pulse rounded-xl" />}>
          <CustomMetricsPanel />
        </Suspense>
      </div>
    </div>
  )
}
