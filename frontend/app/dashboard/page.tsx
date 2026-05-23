"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { useAuth } from "@clerk/nextjs"
import { 
  Activity, 
  Brain, 
  AlertTriangle, 
  CheckCircle2, 
  TrendingUp, 
  TrendingDown,
  ChevronRight,
  Zap,
  Clock,
  ArrowRight
} from "lucide-react"
import { useApi } from "@/hooks/use-api"
import { getMetricValue, METRICS } from "@/lib/prometheus"
import { ActionQueue } from "@/components/dashboard/actions"
import { AINarrator, MirrorRing } from "@/components/dashboard"
import { WeeklyRecapCard } from "@/components/dashboard/WeeklyRecap"
import { DashboardTabs } from "@/components/dashboard/tabs"

function useAuthGuard() {
  const router = useRouter()
  const { isLoaded, isSignedIn } = useAuth()
  
  useEffect(() => {
    if (isLoaded && !isSignedIn) {
      router.replace('/sign-in')
    }
  }, [isLoaded, isSignedIn, router])
}

interface ModelStatus {
  id: string
  name: string
  status: 'healthy' | 'warning' | 'critical'
  drift: number
  accuracy: number
  lastPrediction: string
}

export default function DashboardPage() {
  useAuthGuard()
  const router = useRouter()
  const { backendHealth } = useApi()

  const [models, setModels] = useState<ModelStatus[]>([])
  const [loading, setLoading] = useState(true)
  const [lastUpdated, setLastUpdated] = useState<string | null>(null)
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  useEffect(() => async () => {
    setLoading(true)
    try {
      const [drift, accuracy] = await Promise.all([
        getMetricValue(METRICS.mirrorDifferential).catch(() => null),
        getMetricValue(METRICS.accuracy).catch(() => null),
      ])

      setModels([
        {
          id: "1",
          name: "Fraud Detection",
          status: drift && drift > 0.15 ? 'critical' : drift > 0.05 ? 'warning' : 'healthy',
          drift: drift ?? 0,
          accuracy: accuracy ?? 0.95,
          lastPrediction: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        },
        {
          id: "2",
          name: "Customer Churn",
          status: 'healthy',
          drift: 0.02,
          accuracy: 0.91,
          lastPrediction: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        },
        {
          id: "3",
          name: "LLM Chatbot",
          status: 'warning',
          drift: 0.08,
          accuracy: 0.87,
          lastPrediction: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        },
      ])
      setLastUpdated(new Date().toISOString())
    } catch (err) {
      console.error("Failed to fetch", err)
    } finally {
      setLoading(false)
    }
  }, [])

  const healthyCount = models.filter(m => m.status === 'healthy').length
  const warningCount = models.filter(m => m.status === 'warning').length
  const criticalCount = models.filter(m => m.status === 'critical').length
  const totalModels = models.length

  const getOverallStatus = () => {
    if (criticalCount > 0) return { type: 'critical', message: `${criticalCount} Critical ${criticalCount === 1 ? 'Issue' : 'Issues'}`, color: 'text-destructive' }
    if (warningCount > 0) return { type: 'warning', message: `${warningCount} Warnings`, color: 'text-muted-foreground' }
    return { type: 'healthy', message: 'All Models Healthy', color: 'text-foreground' }
  }

  const status = getOverallStatus()

  return (
    <div className="w-full max-w-5xl mx-auto space-y-8">
      {/* ── Action Queue ── */}
      <ActionQueue />

      {/* ── AI Narrator Insights ── */}
      <div className="space-y-4">
        <h2 className="text-lg font-semibold">AI Insights</h2>
        <div className="grid gap-4 md:grid-cols-2">
          <AINarrator 
            metric="Mirror Differential"
            value={12.4}
            previousValue={8.2}
            modelName="Sentinel Fraud"
            domain="fraud"
          />
          <AINarrator 
            metric="Linguistic Fidelity"
            value={91}
            previousValue={94}
            modelName="Lumina LLM"
            domain="llm"
          />
        </div>
      </div>

      {/* ── System Health ── */}
      <div className="rounded-xl border border-border bg-card p-6">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-lg font-semibold">System Health</h2>
          <span className="text-sm text-foreground">Last updated just now</span>
        </div>
        <div className="flex flex-col md:flex-row items-center justify-center gap-12">
          <div className="text-center">
            <MirrorRing score={88} size="lg" label="Health Score" />
          </div>
          <div className="grid grid-cols-3 gap-6">
            <div className="text-center p-4 rounded-lg bg-muted/30">
              <p className="text-3xl font-bold text-foreground">42</p>
              <p className="text-xs text-muted-foreground mt-1">Models</p>
            </div>
            <div className="text-center p-4 rounded-lg bg-muted/30">
              <p className="text-3xl font-bold text-foreground">38</p>
              <p className="text-xs text-muted-foreground mt-1">Healthy</p>
            </div>
            <div className="text-center p-4 rounded-lg bg-muted/30">
              <p className="text-3xl font-bold text-muted-foreground">4</p>
              <p className="text-xs text-muted-foreground mt-1">Need attention</p>
            </div>
          </div>
        </div>
      </div>

      {/* ── Weekly Recap ── */}
      <WeeklyRecapCard />

      {/* ── Dashboard Tabs ── */}
      <DashboardTabs />
    </div>
  )
}