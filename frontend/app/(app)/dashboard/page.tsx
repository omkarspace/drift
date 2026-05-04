"use client"

import { useEffect, useState } from "react"
import { Gauge, RefreshCw, Server, AlertTriangle, History, LayoutDashboard, TrendingUp, ShieldCheck, Activity, Brain, Sparkles, Clock, ChevronDown } from "lucide-react"
import { useApi } from "@/hooks/use-api"
import { getMetricValue, METRICS } from "@/lib/prometheus"
import { TimeRangeSelector, TimeRange } from "@/components/TimeRangeSelector"
import { DataExport, sampleExportData } from "@/components/DataExport"
import { AlertsConfig } from "@/components/alerts/AlertsConfig"
import { AlertHistory } from "@/components/alerts/AlertHistory"
import { MultiModelSelector, ModelStats } from "@/components/models/MultiModelSelector"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { signOut } from '@/lib/supabase'
import { setAuthCookie } from '@/lib/cookie'
import { WorkspaceSwitcher } from '@/components/workspace/WorkspaceSwitcher'
import { SROnly } from '@/../design-system/a11y'

// Tab Components
import { OverviewTab } from "@/components/dashboard/tabs/overview-tab"
import { PerformanceTab } from "@/components/dashboard/tabs/performance-tab"
import { DataQualityTab } from "@/components/dashboard/tabs/data-quality-tab"
import { InferenceTab } from "@/components/dashboard/tabs/inference-tab"
import { AnalyticsTab } from "@/components/dashboard/tabs/analytics-tab"
import { GovernanceTab } from "@/components/dashboard/tabs/governance-tab"

// Simple auth gate (client-side)
import { useRouter } from 'next/navigation'

function useAuthGuard() {
  const router = useRouter()
  useEffect(() => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('auth_token') : null
    if (!token) {
      // Not authenticated, redirect to login
      router.replace('/login')
    }
  }, [router])
}

export default function DashboardPage() {
  // Enforce simple client-side authentication guard
  useAuthGuard()
  
  const skipToMain = () => {
    const main = document.getElementById('main-content')
    main?.focus()
    main?.scrollIntoView({ behavior: 'smooth' })
  }
  const { backendHealth, modelInfo } = useApi()
  
  const [metrics, setMetrics] = useState({
    mirrorDifferential: null as number | null,
    predictionReflection: null as number | null,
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
  const [lastUpdated, setLastUpdated] = useState<Date>(new Date())

  const handleRefresh = async () => {
    setIsRefreshing(true)
    window.dispatchEvent(new Event('dashboard-refresh'))
    setLastUpdated(new Date())
    setTimeout(() => setIsRefreshing(false), 1000)
  }

  useEffect(() => {
    async function fetchMetrics() {
      setMetricsLoading(true)
      try {
        const [mirrorDifferential, predictionReflection, accuracy, precision, recall, f1, missingValues] = 
          await Promise.all([
            getMetricValue(METRICS.mirrorDifferential).catch(() => null),
            getMetricValue(METRICS.predictionReflection).catch(() => null),
            getMetricValue(METRICS.accuracy).catch(() => null),
            getMetricValue(METRICS.precision).catch(() => null),
            getMetricValue(METRICS.recall).catch(() => null),
            getMetricValue(METRICS.f1).catch(() => null),
            getMetricValue(METRICS.missingValues).catch(() => null),
          ])

        setMetrics({
          mirrorDifferential,
          predictionReflection,
          accuracy,
          precision,
          recall,
          f1,
          dataQuality: missingValues !== null ? 1 - missingValues : null,
        })
        setLastUpdated(new Date())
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

  const tabs = [
    { value: "overview", label: "Overview", icon: Gauge },
    { value: "performance", label: "Performance", icon: TrendingUp },
    { value: "quality", label: "Quality", icon: Activity },
    { value: "inference", label: "Inference", icon: Server },
    { value: "analytics", label: "Analytics", icon: Brain },
    { value: "governance", label: "Governance", icon: ShieldCheck },
  ]

  return (
    <div className="w-full max-w-[1600px] mx-auto py-3 sm:py-5 space-y-5">
      {/* Skip link for accessibility */}
      <a
        href="#main-content"
        onClick={(e) => {
          e.preventDefault()
          skipToMain()
        }}
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:px-4 focus:py-2 focus:bg-primary focus:text-white focus:rounded-lg"
      >
        Skip to main content
      </a>

      {/* ── Command Bar ── */}
      <div className="rounded-2xl border border-border/30 bg-card/40 backdrop-blur-sm p-4 sm:p-5 transition-all">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-5">
          {/* Left: title + status */}
          <div className="flex items-center gap-3.5">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500/15 to-violet-500/15 border border-indigo-500/10">
              <LayoutDashboard className="h-5 w-5 text-indigo-400" />
            </div>
            <div>
              <h1 className="text-lg sm:text-xl font-bold tracking-tight flex items-center gap-2">
                Model Observatory
                <span className="hidden sm:inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-indigo-500/10 to-violet-500/10 border border-indigo-500/15 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-indigo-400">
                  <Sparkles className="h-2.5 w-2.5" /> Live
                </span>
              </h1>
              <div className="flex items-center gap-3 text-[11px] text-muted-foreground/50">
                {backendHealth ? (
                  <span className="flex items-center gap-1 text-emerald-500/80">
                    <span className="relative flex h-1.5 w-1.5">
                      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                      <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-500" />
                    </span>
                    Connected
                  </span>
                ) : (
                  <span className="flex items-center gap-1 text-rose-500/80">
                    <AlertTriangle className="h-3 w-3" /> Offline
                  </span>
                )}
                <span className="text-border">•</span>
                <span className="flex items-center gap-1">
                  <Clock className="h-3 w-3" />
                  Updated {lastUpdated.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
            </div>
          </div>
          
          {/* Right: controls */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            <MultiModelSelector
              selectedModelId={selectedModel}
              onSelectModel={setSelectedModel}
            />
            <WorkspaceSwitcher />
            
            <div className="hidden sm:block h-8 w-px bg-border/20" />
            
            <div className="flex items-center gap-1.5">
              <TimeRangeSelector value={timeRange} onChange={setTimeRange} />

              <button
                onClick={handleRefresh}
                disabled={isRefreshing}
                className="h-9 w-9 flex items-center justify-center rounded-xl border border-border/30 bg-card/40 text-muted-foreground/60 hover:text-foreground hover:bg-card/80 hover:border-border/50 transition-all disabled:opacity-40"
                aria-label="Refresh metrics"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
              </button>
              
              <button
                onClick={() => setAlertHistoryOpen(true)}
                className="h-9 w-9 flex items-center justify-center rounded-xl border border-border/30 bg-card/40 text-muted-foreground/60 hover:text-foreground hover:bg-card/80 hover:border-border/50 transition-all"
                aria-label="View alert history"
              >
                <History className="h-3.5 w-3.5" />
              </button>
              
              <DataExport data={sampleExportData} />
              <button
                onClick={async () => {
                  try {
                    await signOut()
                    localStorage.removeItem('auth_token')
                    setAuthCookie(null)
                    // Redirect to login page after sign-out
                    window.location.href = '/login'
                  } catch (e) {
                    console.error('Logout failed', e)
                  }
                }}
                className="h-9 ml-2 flex items-center justify-center rounded-xl border border-border/30 bg-card/40 text-muted-foreground/60 hover:text-foreground hover:bg-card/80 hover:border-border/50 transition-all"
                aria-label="Sign out"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
        
        {/* Model stats strip */}
        <div className="mt-4 pt-4 border-t border-border/15">
          <ModelStats modelId={selectedModel} />
        </div>
      </div>

      {/* ── Tab Navigation ── */}
      <Tabs defaultValue="overview" className="space-y-5" id="main-content">
        <div className="overflow-x-auto hide-scrollbar">
          <div className="inline-flex rounded-xl border border-border/30 bg-card/30 backdrop-blur-sm p-1 min-w-max">
            <TabsList className="bg-transparent border-none gap-0.5">
              {tabs.map((tab) => {
                const Icon = tab.icon
                return (
                  <TabsTrigger
                    key={tab.value}
                    value={tab.value}
                    className="rounded-lg px-4 py-2 gap-2 text-muted-foreground/60 data-[state=active]:bg-card/80 data-[state=active]:text-foreground data-[state=active]:shadow-sm data-[state=active]:border data-[state=active]:border-border/30 transition-all whitespace-nowrap"
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span className="text-[11px] font-semibold uppercase tracking-wider">{tab.label}</span>
                  </TabsTrigger>
                )
              })}
            </TabsList>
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

        <TabsContent value="governance">
          <GovernanceTab selectedModel={selectedModel} />
        </TabsContent>
      </Tabs>

      {/* Overlays */}
      <AlertHistory isOpen={alertHistoryOpen} onClose={() => setAlertHistoryOpen(false)} />
      <AlertsConfig isOpen={alertsOpen} onClose={() => setAlertsOpen(false)} />
    </div>
  )
}
