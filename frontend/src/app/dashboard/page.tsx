"use client"

import { useEffect, useState, Suspense, useRef, lazy } from "react"
import { Activity, Brain, Clock, Database, Gauge, TrendingUp, Loader2, Bell, Settings, RefreshCw, Server, AlertTriangle, History } from "lucide-react"

import { MetricCard } from "@/components/dashboard/MetricCard"
import { DriftChart } from "@/components/charts/DriftChart"
import { Skeleton } from "@/components/ui/skeleton"
import { AlertDrillDown } from "@/components/alerts/AlertDrillDown"
import { PredictionPlayground } from "@/components/predictions/PredictionPlayground"
import { ConfusionMatrix } from "@/components/charts/ConfusionMatrix"
import { getMetricValue, METRICS } from "@/lib/prometheus"
import { ErrorBoundary } from "@/components/ErrorBoundary"
import { TimeRangeSelector, TimeRange } from "@/components/TimeRangeSelector"
import { DataExport, sampleExportData } from "@/components/DataExport"
import { AlertsConfig } from "@/components/alerts/AlertsConfig"
import { AlertHistory } from "@/components/alerts/AlertHistory"
import { MultiModelSelector, ModelStats } from "@/components/models/MultiModelSelector"
import { PredictionTester } from "@/components/predictions/PredictionTester"
import { AIAssistant } from "@/components/AIAssistant"
import { DashboardTOC } from "@/components/dashboard/DashboardTOC"
import { useAuth } from "@/lib/auth-context"
import { api, ModelInfoResponse } from "@/lib/api"
import { useModelMetrics, useDriftDetection, useAlerts } from "@/lib/query-provider"
import { ModelHealthScore } from "@/components/dashboard/ModelHealthScore"
import { RecommendationPanel } from "@/components/alerts/RecommendationPanel"

const SliceDashboard = lazy(() => import("@/components/dashboard/SliceDashboard").then(m => ({ default: m.SliceDashboard })))
const CustomMetricsPanel = lazy(() => import("@/components/dashboard/CustomMetricsPanel").then(m => ({ default: m.CustomMetricsPanel })))
const ABTestDashboard = lazy(() => import("@/components/models/ABTestDashboard").then(m => ({ default: m.ABTestDashboard })))
const PredictionDistribution = lazy(() => import("@/components/predictions/PredictionDistribution").then(m => ({ default: m.PredictionDistribution })))
const FeatureAttributionChart = lazy(() => import("@/components/charts/FeatureAttributionChart").then(m => ({ default: m.FeatureAttributionChart })))

export default function DashboardPage() {
  const { backendHealth } = useAuth()
  const [modelInfo, setModelInfo] = useState<ModelInfoResponse | null>(null)
  const [modelInfoLoading, setModelInfoLoading] = useState(false)
  const [modelInfoError, setModelInfoError] = useState<string | null>(null)

  const [metrics, setMetrics] = useState({
    dataDrift: null as number | null,
    predictionDrift: null as number | null,
    accuracy: null as number | null,
    precision: null as number | null,
    recall: null as number | null,
    f1: null as number | null,
    dataQuality: null as number | null,
  })
  const [metricsLoading, setMetricsLoading] = useState(true)

  const [timeRange, setTimeRange] = useState<TimeRange>("1h")
  const [selectedModel, setSelectedModel] = useState("1")
  const [alertsOpen, setAlertsOpen] = useState(false)
  const [alertHistoryOpen, setAlertHistoryOpen] = useState(false)
  const [isRefreshing, setIsRefreshing] = useState(false)

  // Fetch model info from backend
  useEffect(() => {
    async function fetchModelInfo() {
      if (!backendHealth) return
      setModelInfoLoading(true)
      setModelInfoError(null)
      try {
        const info = await api.getModelInfo()
        setModelInfo(info)
      } catch (err) {
        setModelInfoError(err instanceof Error ? err.message : 'Failed to load model info')
      } finally {
        setModelInfoLoading(false)
      }
    }
    fetchModelInfo()
  }, [backendHealth])

  const handleRefresh = async () => {
    setIsRefreshing(true)
    window.dispatchEvent(new Event('dashboard-refresh'))
    setTimeout(() => setIsRefreshing(false), 1000)
  }

  useEffect(() => {
    async function fetchMetrics() {
      setMetricsLoading(true)
      try {
        const [dataDrift, predictionDrift, accuracy, precision, recall, f1, missingValues] = 
          await Promise.all([
            getMetricValue(METRICS.dataDrift),
            getMetricValue(METRICS.predictionDrift),
            getMetricValue(METRICS.accuracy),
            getMetricValue(METRICS.precision),
            getMetricValue(METRICS.recall),
            getMetricValue(METRICS.f1),
            getMetricValue(METRICS.missingValues),
          ])

        setMetrics({
          dataDrift,
          predictionDrift,
          accuracy,
          precision,
          recall,
          f1,
          dataQuality: missingValues !== null ? 1 - missingValues : null,
        })
      } finally {
        setMetricsLoading(false)
      }
    }

    fetchMetrics()
    const interval = setInterval(fetchMetrics, 30000)
    
    const handleManualRefresh = () => fetchMetrics()
    window.addEventListener('dashboard-refresh', handleManualRefresh)
    
    return () => {
      clearInterval(interval)
      window.removeEventListener('dashboard-refresh', handleManualRefresh)
    }
  }, [selectedModel, timeRange])

  return (
    <div className="min-h-screen bg-background pt-16">
      {/* Header */}
      <header className="border-b bg-card">
        <div className="container mx-auto px-4 py-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-center gap-3">
              <Brain className="h-8 w-8 text-primary" />
              <div>
                <h1 className="text-2xl font-bold">Model Performance Dashboard</h1>
                <p className="text-sm text-muted-foreground">
                  Real-time ML model performance tracking
                </p>
              </div>
            </div>
            
            {/* Model Selector */}
            <div className="flex items-center gap-3">
              {/* Backend Status */}
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-muted">
                {backendHealth ? (
                  <>
                    <Server className="h-4 w-4 text-green-500" />
                    <span className="text-sm text-green-500">API Online</span>
                  </>
                ) : (
                  <>
                    <AlertTriangle className="h-4 w-4 text-yellow-500" />
                    <span className="text-sm text-yellow-500">API Offline</span>
                  </>
                )}
              </div>
              
              <MultiModelSelector
                selectedModelId={selectedModel}
                onSelectModel={setSelectedModel}
              />
            </div>
          </div>

          {/* Toolbar */}
          <div className="mt-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <ModelStats modelId={selectedModel} />
            
            <div className="flex items-center gap-2 flex-wrap">
              <TimeRangeSelector
                value={timeRange}
                onChange={setTimeRange}
              />
              
              <button
                onClick={handleRefresh}
                disabled={isRefreshing}
                className="p-2 text-muted-foreground hover:text-foreground transition-colors rounded-lg hover:bg-muted/50 disabled:opacity-50"
                title="Refresh data"
              >
                <RefreshCw className={`h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`} />
              </button>
              
              <button
                onClick={() => setAlertHistoryOpen(true)}
                className="p-2 text-muted-foreground hover:text-foreground transition-colors rounded-lg hover:bg-muted/50"
                title="Alert History"
              >
                <History className="h-4 w-4" />
              </button>
              
              <button
                onClick={() => setAlertsOpen(true)}
                className="p-2 text-muted-foreground hover:text-foreground transition-colors rounded-lg hover:bg-muted/50"
                title="Configure alerts"
              >
                <Bell className="h-4 w-4" />
              </button>
              
              <DataExport data={sampleExportData} />
            </div>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-6">
        <DashboardTOC />

        {/* Key Metrics */}
        <section id="key-metrics" className="mb-8">
          <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <Gauge className="h-5 w-5" />
            Key Metrics
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="animate-observatory-reveal delay-100">
              <MetricCard
                title="Data Drift"
                value={metrics.dataDrift}
                description="Overall data drift from reference"
                thresholds={{ warning: 0.3, critical: 0.6 }}
                isLoading={metricsLoading}
              />
            </div>
            <div className="animate-observatory-reveal delay-200">
              <MetricCard
                title="Prediction Drift"
                value={metrics.predictionDrift}
                description="Drift in prediction distribution"
                thresholds={{ warning: 0.3, critical: 0.6 }}
                isLoading={metricsLoading}
              />
            </div>
            <div className="animate-observatory-reveal delay-300">
              <MetricCard
                title="Model Accuracy"
                value={metrics.accuracy}
                description="Rolling accuracy (requires feedback)"
                thresholds={{ warning: 0.7, critical: 0.85 }}
                isLoading={metricsLoading}
              />
            </div>
            <div className="animate-observatory-reveal delay-400">
              <MetricCard
                title="Data Quality"
                value={metrics.dataQuality}
                description="Missing values ratio"
                thresholds={{ warning: 0.9, critical: 0.98 }}
                inverse
                isLoading={metricsLoading}
              />
            </div>
          </div>
        </section>

         {/* Model Performance */}
         <section id="model-performance" className="mb-8">
           <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
             <TrendingUp className="h-5 w-5" />
             Model Performance
           </h2>
           <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
             <div className="animate-observatory-reveal delay-100">
               <MetricCard
                 title="Precision"
                 value={metrics.precision}
                 description="Model precision score"
                 thresholds={{ warning: 0.6, critical: 0.8 }}
                 isLoading={metricsLoading}
               />
             </div>
             <div className="animate-observatory-reveal delay-200">
               <MetricCard
                 title="Recall"
                 value={metrics.recall}
                 description="Model recall score"
                 thresholds={{ warning: 0.6, critical: 0.8 }}
                 isLoading={metricsLoading}
               />
             </div>
             <div className="animate-observatory-reveal delay-300">
               <MetricCard
                 title="F1 Score"
                 value={metrics.f1}
                 description="Harmonic mean of precision and recall"
                 thresholds={{ warning: 0.6, critical: 0.8 }}
                 isLoading={metricsLoading}
               />
             </div>
           </div>
         </section>
         
         <section id="confusion-matrix" className="mb-8">
           <ConfusionMatrix title="Classification Confusion Matrix" modelId={selectedModel} />
         </section>

        <section id="slice-fairness" className="mb-8">
          <Suspense fallback={<Skeleton height={200} />}>
            <SliceDashboard timeRange={timeRange} />
          </Suspense>
        </section>

        <section id="alert-drilldown" className="mb-8">
          <AlertDrillDown />
        </section>

        <section id="health-score" className="mb-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <ModelHealthScore modelId="iris-classifier" />
            <RecommendationPanel modelId="iris-classifier" />
          </div>
        </section>

        <section id="prediction-playground" className="mb-8">
          <PredictionPlayground 
            modelFeatures={modelInfo?.input_features || ['sepal_length', 'sepal_width', 'petal_length', 'petal_width']}
          />
        </section>
        <section id="ai-assistant" className="mb-8">
          <AIAssistant />
        </section>

        <section id="prediction-distribution" className="mb-8">
          <Suspense fallback={<Skeleton height={200} />}>
            <PredictionDistribution />
          </Suspense>
        </section>

        <section id="feature-attribution" className="mb-8">
          <Suspense fallback={<Skeleton height={200} />}>
            <FeatureAttributionChart />
          </Suspense>
        </section>

        <section id="ab-testing" className="mb-8">
          <Suspense fallback={<Skeleton height={200} />}>
            <ABTestDashboard />
          </Suspense>
        </section>

        <section id="custom-metrics" className="mb-8">
          <Suspense fallback={<Skeleton height={200} />}>
            <CustomMetricsPanel />
          </Suspense>
        </section>

        <section id="feature-drift" className="mb-8">
          <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <Activity className="h-5 w-5" />
            Feature Drift Analysis
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <DriftChart
              title="Sepal Length Drift"
              metric={METRICS.dataDrift}
              feature="sepal_length"
              thresholds={{ warning: 0.3, critical: 0.5 }}
            />
            <DriftChart
              title="Sepal Width Drift"
              metric={METRICS.dataDrift}
              feature="sepal_width"
              thresholds={{ warning: 0.3, critical: 0.5 }}
            />
            <DriftChart
              title="Petal Length Drift"
              metric={METRICS.dataDrift}
              feature="petal_length"
              thresholds={{ warning: 0.3, critical: 0.5 }}
            />
            <DriftChart
              title="Petal Width Drift"
              metric={METRICS.dataDrift}
              feature="petal_width"
              thresholds={{ warning: 0.3, critical: 0.5 }}
            />
          </div>
        </section>

        <section id="api-performance" className="mb-8">
          <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <Clock className="h-5 w-5" />
            API Performance
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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
        </section>

        <section id="model-info" className="mb-8">
          <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <Database className="h-5 w-5" />
            Model Information
          </h2>
          <div className="bg-card rounded-lg border p-4">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
              <div>
                <p className="text-muted-foreground">Model Type</p>
                <p className="font-medium">{modelInfo?.name || 'Iris Classifier'}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Framework</p>
                <p className="font-medium">scikit-learn</p>
              </div>
              <div>
                <p className="text-muted-foreground">Version</p>
                <p className="font-medium">{modelInfo?.version || '1.0.0'}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Features</p>
                <p className="font-medium">{modelInfo?.input_features?.length || 4} features</p>
              </div>
            </div>
          </div>
        </section>

        <section id="prediction-tester" className="mb-8">
          <PredictionTester 
            modelFeatures={modelInfo?.input_features || ['sepal_length', 'sepal_width', 'petal_length', 'petal_width']}
            modelClasses={modelInfo?.output_classes || ['setosa', 'versicolor', 'virginica']}
          />
        </section>
      </main>

      {/* Alert History Panel */}
      {alertHistoryOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="w-full max-w-6xl h-[80vh] bg-card rounded-2xl shadow-xl overflow-hidden">
            <AlertHistory />
            <button
              onClick={() => setAlertHistoryOpen(false)}
              className="absolute top-4 right-4 p-2 bg-card rounded-full shadow-lg hover:bg-muted transition-colors"
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
            </button>
          </div>
        </div>
      )}

      {/* Alerts Configuration Modal */}
      <AlertsConfig 
        isOpen={alertsOpen} 
        onClose={() => setAlertsOpen(false)} 
      />
    </div>
  )
}
