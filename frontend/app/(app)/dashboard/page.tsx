"use client"

import { useEffect, useState } from "react"
import { Gauge, RefreshCw, Server, AlertTriangle, History, Bell, LayoutDashboard, TrendingUp, ShieldCheck, Activity, Brain } from "lucide-react"
import { useApi } from "@/hooks/use-api"
import { getMetricValue, METRICS } from "@/lib/prometheus"
import { TimeRangeSelector, TimeRange } from "@/components/TimeRangeSelector"
import { DataExport, sampleExportData } from "@/components/DataExport"
import { AlertsConfig } from "@/components/alerts/AlertsConfig"
import { AlertHistory } from "@/components/alerts/AlertHistory"
import { MultiModelSelector, ModelStats } from "@/components/models/MultiModelSelector"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"

// Tab Components
import { OverviewTab } from "@/components/dashboard/tabs/overview-tab"
import { PerformanceTab } from "@/components/dashboard/tabs/performance-tab"
import { DataQualityTab } from "@/components/dashboard/tabs/data-quality-tab"
import { InferenceTab } from "@/components/dashboard/tabs/inference-tab"
import { AnalyticsTab } from "@/components/dashboard/tabs/analytics-tab"

export default function DashboardPage() {
  const { backendHealth, modelInfo } = useApi()
  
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
            getMetricValue(METRICS.dataDrift).catch(() => null),
            getMetricValue(METRICS.predictionDrift).catch(() => null),
            getMetricValue(METRICS.accuracy).catch(() => null),
            getMetricValue(METRICS.precision).catch(() => null),
            getMetricValue(METRICS.recall).catch(() => null),
            getMetricValue(METRICS.f1).catch(() => null),
            getMetricValue(METRICS.missingValues).catch(() => null),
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
      } catch (err) {
        console.error("Failed to fetch metrics", err)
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
    <div className="w-full max-w-[1600px] mx-auto py-4 sm:py-6 space-y-6">
      {/* Header Sticky Container */}
      <div className="glass-strong rounded-3xl border border-border/40 p-3 sm:p-6 shadow-2xl shadow-primary/5">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary border border-primary/20 shadow-inner">
              <LayoutDashboard className="h-7 w-7" />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-black tracking-tight gradient-text">Model Observatory</h1>
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-muted-foreground/60">
                {backendHealth ? (
                  <span className="flex items-center gap-1.5 text-emerald-500">
                    <Server className="h-3.5 w-3.5" /> Platform Active
                  </span>
                ) : (
                  <span className="flex items-center gap-1.5 text-red-500">
                    <AlertTriangle className="h-3.5 w-3.5" /> Platform Offline
                  </span>
                )}
                <span>•</span>
                <span className="flex items-center gap-1.5">
                  <ShieldCheck className="h-3.5 w-3.5" /> Production Grade
                </span>
              </div>
            </div>
          </div>
          
          <div className="flex flex-col sm:flex-row items-center gap-3">
            <MultiModelSelector
              selectedModelId={selectedModel}
              onSelectModel={setSelectedModel}
            />
            <div className="h-10 w-[1px] bg-border/40 hidden sm:block mx-1" />
            <div className="flex items-center gap-2">
              <TimeRangeSelector value={timeRange} onChange={setTimeRange} />
              <button
                onClick={handleRefresh}
                disabled={isRefreshing}
                className="h-10 w-10 flex items-center justify-center rounded-xl bg-muted/50 hover:bg-muted transition-all border border-border/40 disabled:opacity-50"
              >
                <RefreshCw className={`h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`} />
              </button>
              <button
                onClick={() => setAlertHistoryOpen(true)}
                className="h-10 w-10 flex items-center justify-center rounded-xl bg-muted/50 hover:bg-muted transition-all border border-border/40"
              >
                <History className="h-4 w-4" />
              </button>
              <DataExport data={sampleExportData} />
            </div>
          </div>
        </div>
        
        <div className="mt-6 pt-6 border-t border-border/20">
          <ModelStats modelId={selectedModel} />
        </div>
      </div>

      {/* Main Content Tabs */}
      <Tabs defaultValue="overview" className="space-y-6">
        <div className="relative">
          <div className="overflow-x-auto hide-scrollbar glass-mask-edge pb-1">
            <div className="glass rounded-2xl p-1.5 border border-border/40 inline-flex shadow-sm min-w-max ml-1">
              <TabsList className="bg-transparent border-none gap-1">
                <TabsTrigger value="overview" className="rounded-xl data-[state=active]:glass-strong data-[state=active]:shadow-md gap-2 px-4 whitespace-nowrap">
                  <Gauge className="w-4 h-4" />
                  <span className="font-bold text-[10px] sm:text-xs uppercase tracking-widest">Overview</span>
                </TabsTrigger>
                <TabsTrigger value="performance" className="rounded-xl data-[state=active]:glass-strong data-[state=active]:shadow-md gap-2 px-4 whitespace-nowrap">
                  <TrendingUp className="w-4 h-4" />
                  <span className="font-bold text-[10px] sm:text-xs uppercase tracking-widest">Performance</span>
                </TabsTrigger>
                <TabsTrigger value="quality" className="rounded-xl data-[state=active]:glass-strong data-[state=active]:shadow-md gap-2 px-4 whitespace-nowrap">
                  <Activity className="w-4 h-4" />
                  <span className="font-bold text-[10px] sm:text-xs uppercase tracking-widest">Quality</span>
                </TabsTrigger>
                <TabsTrigger value="inference" className="rounded-xl data-[state=active]:glass-strong data-[state=active]:shadow-md gap-2 px-4 whitespace-nowrap">
                  <Server className="w-4 h-4" />
                  <span className="font-bold text-[10px] sm:text-xs uppercase tracking-widest">Inference</span>
                </TabsTrigger>
                <TabsTrigger value="analytics" className="rounded-xl data-[state=active]:glass-strong data-[state=active]:shadow-md gap-2 px-4 whitespace-nowrap">
                  <Brain className="w-4 h-4" />
                  <span className="font-bold text-[10px] sm:text-xs uppercase tracking-widest">Analytics</span>
                </TabsTrigger>
              </TabsList>
            </div>
          </div>
        </div>

        <TabsContent value="overview">
          <OverviewTab metrics={metrics} metricsLoading={metricsLoading} selectedModel={selectedModel} />
        </TabsContent>

        <TabsContent value="performance">
          <PerformanceTab metrics={metrics} metricsLoading={metricsLoading} selectedModel={selectedModel} />
        </TabsContent>

        <TabsContent value="quality">
          <DataQualityTab timeRange={timeRange} selectedModel={selectedModel} />
        </TabsContent>

        <TabsContent value="inference">
          <InferenceTab modelInfo={modelInfo} selectedModel={selectedModel} />
        </TabsContent>

        <TabsContent value="analytics">
          <AnalyticsTab selectedModel={selectedModel} />
        </TabsContent>
      </Tabs>

      {/* Overlays */}
      <AlertHistory isOpen={alertHistoryOpen} onClose={() => setAlertHistoryOpen(false)} />
      <AlertsConfig isOpen={alertsOpen} onClose={() => setAlertsOpen(false)} />
    </div>
  )
}