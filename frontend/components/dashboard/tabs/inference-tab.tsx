"use client"

import { Clock, Terminal, FlaskConical, MousePointer2 } from "lucide-react"
import { ReflectionChart } from "@/components/charts/ReflectionChart"
import { PredictionPlayground } from "@/components/predictions/PredictionPlayground"
import { PredictionTester } from "@/components/predictions/PredictionTester"
import dynamic from "next/dynamic"
import { Suspense } from "react"

const CustomMetricsPanel = dynamic(() => import("@/components/dashboard/CustomMetricsPanel").then(m => m.CustomMetricsPanel), { ssr: false })

function LoadingSkeleton({ height = "300px" }: { height?: string }) {
  return <div className="rounded-xl bg-muted/10 animate-pulse" style={{ height }} />
}

interface InferenceTabProps {
  modelInfo: any
  selectedModel: string
}

export function InferenceTab({ modelInfo, selectedModel }: InferenceTabProps) {
  const defaultFeatures = ['sepal_length', 'sepal_width', 'petal_length', 'petal_width']
  const defaultClasses = ['setosa', 'versicolor', 'virginica']

  return (
    <div className="space-y-5 animate-fade-in-up">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="space-y-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-500/10">
              <FlaskConical className="w-4 h-4 text-teal-400" />
            </div>
            <div>
              <h3 className="font-bold text-sm tracking-tight">Inference Playground</h3>
              <p className="text-[10px] text-muted-foreground/40">Test model predictions in real-time</p>
            </div>
          </div>
          <PredictionPlayground 
            modelFeatures={modelInfo?.input_features || defaultFeatures}
          />
        </div>

        <div className="space-y-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-violet-500/10">
              <MousePointer2 className="w-4 h-4 text-violet-400" />
            </div>
            <div>
              <h3 className="font-bold text-sm tracking-tight">Unit Testing</h3>
              <p className="text-[10px] text-muted-foreground/40">Automated model validation</p>
            </div>
          </div>
          <PredictionTester 
            modelFeatures={modelInfo?.input_features || defaultFeatures}
            modelClasses={modelInfo?.output_classes || defaultClasses}
          />
        </div>
      </div>

      <div className="space-y-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/10">
            <Clock className="w-4 h-4 text-emerald-400" />
          </div>
          <div>
            <h3 className="font-bold text-sm tracking-tight">API Performance Metrics</h3>
            <p className="text-[10px] text-muted-foreground/40">Latency percentiles & throughput</p>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <ReflectionChart
            title="Request Latency (p50)"
            metric="histogram_quantile(0.50, rate(model_request_latency_seconds_bucket[5m]))"
            thresholds={{ warning: 0.1, critical: 0.5 }}
          />
          <ReflectionChart
            title="Request Latency (p99)"
            metric="histogram_quantile(0.99, rate(model_request_latency_seconds_bucket[5m]))"
            thresholds={{ warning: 0.5, critical: 1.0 }}
          />
        </div>
      </div>

      <div className="space-y-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-500/10">
            <Terminal className="w-4 h-4 text-amber-400" />
          </div>
          <div>
            <h3 className="font-bold text-sm tracking-tight">Custom Monitoring Queries</h3>
            <p className="text-[10px] text-muted-foreground/40">PromQL query builder</p>
          </div>
        </div>
        <Suspense fallback={<LoadingSkeleton />}>
          <CustomMetricsPanel />
        </Suspense>
      </div>
    </div>
  )
}
