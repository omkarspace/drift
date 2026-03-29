"use client"

import { useEffect, useState, Suspense, useRef } from "react"
import { Activity, Brain, Clock, Database, Gauge, TrendingUp, Loader2, Bell, Settings, RefreshCw, Server, AlertTriangle, History } from "lucide-react"
type Msg = { role: "user" | "ai"; text: string; id: string };
function generateAiResponse(userInput: string, history: Msg[]): string {
  const t = userInput.toLowerCase().trim();
  if (!t) return "How can I assist you today?";
  if (t.includes("hello") || t.includes("hi")) {
    return "Hello! I’m Drift AI assistant. I can help explain drift detection, AI insights, and recommended actions.";
  }
  if (t.includes("drift")) {
    return "Drift detection identifies distribution changes in data and model behavior. You can set thresholds and alerts.";
  }
  if (t.includes("dashboard") || t.includes("insight") ) {
    return "From the dashboard you can view AI insights, prompts, and suggested actions.";
  }
  const lastUser = history.filter((m) => m.role === "user").slice(-1)[0]?.text ?? "data";
  return `In short: ${userInput}. Context: ${lastUser}. Want a step-by-step example?`;
}

import { MetricCard } from "@/components/MetricCard"
import { DriftChart } from "@/components/DriftChart"
import { SliceDashboard } from "@/components/SliceDashboard"
import { AlertDrillDown } from "@/components/AlertDrillDown"
import { PredictionPlayground } from "@/components/PredictionPlayground"
import { ConfusionMatrix } from "@/components/ConfusionMatrix"
import { getMetricValue, METRICS } from "@/lib/prometheus"
import { ErrorBoundary } from "@/components/ErrorBoundary"
import { TimeRangeSelector, TimeRange } from "@/components/TimeRangeSelector"
import { DataExport, sampleExportData } from "@/components/DataExport"
import { AlertsConfig } from "@/components/AlertsConfig"
import { AlertHistory } from "@/components/AlertHistory"
import { MultiModelSelector, ModelStats } from "@/components/MultiModelSelector"
import { PredictionTester } from "@/components/PredictionTester"
import { AIAssistant } from "@/components/AIAssistant"
import { CustomMetricsPanel } from "@/components/CustomMetricsPanel"
import { ABTestDashboard } from "@/components/ABTestDashboard"
import { PredictionDistribution } from "@/components/PredictionDistribution"
import { FeatureAttributionChart } from "@/components/FeatureAttributionChart"
import { useAuth } from "@/lib/auth-context"
import { api, ModelInfoResponse } from "@/lib/api"
import { useModelMetrics, useDriftDetection, useAlerts } from "@/lib/query-provider"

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
        {/* Key Metrics */}
        <section className="mb-8">
          <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <Gauge className="h-5 w-5" />
            Key Metrics
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <MetricCard
              title="Data Drift"
              value={metrics.dataDrift}
              description="Overall data drift from reference"
              thresholds={{ warning: 0.3, critical: 0.6 }}
              isLoading={metricsLoading}
            />
            <MetricCard
              title="Prediction Drift"
              value={metrics.predictionDrift}
              description="Drift in prediction distribution"
              thresholds={{ warning: 0.3, critical: 0.6 }}
              isLoading={metricsLoading}
            />
            <MetricCard
              title="Model Accuracy"
              value={metrics.accuracy}
              description="Rolling accuracy (requires feedback)"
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
        </section>

         {/* Model Performance */}
         <section className="mb-8">
           <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
             <TrendingUp className="h-5 w-5" />
             Model Performance
           </h2>
           <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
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
               description="Harmonic mean of precision and recall"
               thresholds={{ warning: 0.6, critical: 0.8 }}
               isLoading={metricsLoading}
             />
           </div>
         </section>
         
         {/* Confusion Matrix */}
         <section className="mb-8">
           <ConfusionMatrix title="Classification Confusion Matrix" modelId={selectedModel} />
         </section>

        {/* Slice & Fairness Monitoring */}
        <section className="mb-8">
          <SliceDashboard timeRange={timeRange} />
        </section>

        {/* Alert Drill-Down */}
        <section className="mb-8">
          <AlertDrillDown />
        </section>

        {/* Prediction Playground */}
        <section className="mb-8">
          <PredictionPlayground 
            modelFeatures={modelInfo?.input_features || ['sepal_length', 'sepal_width', 'petal_length', 'petal_width']}
          />
        </section>
             {/* AI Assistant (Live Chat) - modular component */}
             <section className="mb-8">
               <AIAssistant />
             </section>

        {/* Prediction Distribution */}
        <section className="mb-8">
          <PredictionDistribution />
        </section>

        {/* Feature Attribution Drift */}
        <section className="mb-8">
          <FeatureAttributionChart />
        </section>

        {/* A/B Testing */}
        <section className="mb-8">
          <ABTestDashboard />
        </section>

        {/* Custom Metrics */}
        <section className="mb-8">
          <CustomMetricsPanel />
        </section>

        {/* Feature Drift Analysis */}
        <section className="mb-8">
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

        {/* API Performance */}
        <section className="mb-8">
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

        {/* Model Info */}
        <section className="mb-8">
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

        {/* Prediction Tester */}
        <section className="mb-8">
          <PredictionTester 
            modelFeatures={modelInfo?.input_features || ['sepal_length', 'sepal_width', 'petal_length', 'petal_width']}
            modelClasses={modelInfo?.output_classes || ['setosa', 'versicolor', 'virginica']}
          />
        </section>
      </main>

      {/* Alert History Panel */}
      {alertHistoryOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="w-full max-w-6xl h-[80vh] bg-white dark:bg-slate-950 rounded-2xl shadow-xl overflow-hidden">
            <AlertHistory />
            <button
              onClick={() => setAlertHistoryOpen(false)}
              className="absolute top-4 right-4 p-2 bg-white dark:bg-slate-800 rounded-full shadow-lg hover:bg-slate-100 dark:hover:bg-slate-700"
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
