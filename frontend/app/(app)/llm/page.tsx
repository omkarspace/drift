"use client"

import { useEffect, useState } from "react"
import { Bot, Clock, DollarSign, ThumbsUp, ThumbsDown, AlertTriangle, TrendingUp, TrendingDown, Minus, Activity, LayoutDashboard, Database, Zap } from "lucide-react"
import { api, type LLMMetricsResponse } from "@/lib/api"
import { MetricCard } from "@/components/dashboard/MetricCard"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Badge } from "@/components/ui/badge"

export default function LLMPage() {
  const [selectedModel, setSelectedModel] = useState<string>("gpt-4-customer-support")
  const [selectedWindow, setSelectedWindow] = useState<string>("24h")
  const [metrics, setMetrics] = useState<LLMMetricsResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [models, setModels] = useState<string[]>([])

  useEffect(() => {
    async function fetchModels() {
      try {
        const data = await api.listLLMModels()
        setModels(data.models)
        if (data.models.length > 0 && !selectedModel) {
          setSelectedModel(data.models[0])
        }
      } catch (err) {
        console.error("Failed to fetch LLM models:", err)
      }
    }
    fetchModels()
  }, [])

  useEffect(() => {
    async function fetchMetrics() {
      if (!selectedModel) return
      setLoading(true)
      setError(null)
      try {
        const data = await api.getLLMMetrics(selectedModel, selectedWindow)
        setMetrics(data)
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load metrics")
      } finally {
        setLoading(false)
      }
    }

    fetchMetrics()
  }, [selectedModel, selectedWindow])

  const formatCost = (cost: number) => {
    if (cost < 0.01) return `$${(cost * 1000).toFixed(2)}m`
    return `$${cost.toFixed(2)}`
  }

  const formatLatency = (ms: number) => {
    if (ms < 1000) return `${ms.toFixed(0)}ms`
    return `${(ms / 1000).toFixed(1)}s`
  }

  const sampleModels = ["gpt-4-customer-support", "claude-support-bot", "mistral-support"]
  const displayModels = models.length > 0 ? models : sampleModels

  return (
    <div className="w-full max-w-[1600px] mx-auto py-4 sm:py-6 space-y-6">
      {/* Premium Header */}
      <div className="glass-strong rounded-3xl border border-border/40 p-6 flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 shadow-inner">
            <Bot className="h-7 w-7" />
          </div>
          <div>
            <h1 className="text-2xl font-black tracking-tight gradient-text">Lexicon Observability</h1>
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground/60">
              <span className="flex items-center gap-1.5">
                <Activity className="h-3.5 w-3.5 text-emerald-500" /> Real-time Sampling
              </span>
              <span>•</span>
              <span className="flex items-center gap-1.5">
                <Database className="h-3.5 w-3.5" /> {displayModels.length} Models Tracked
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <select
            value={selectedModel}
            onChange={(e) => setSelectedModel(e.target.value)}
            className="h-11 px-4 rounded-xl border bg-muted/50 border-border/40 text-sm font-bold focus:outline-none focus:ring-2 focus:ring-emerald-500/30 min-w-[200px]"
          >
            {displayModels.map((model) => (
              <option key={model} value={model}>{model}</option>
            ))}
          </select>
          <select
            value={selectedWindow}
            onChange={(e) => setSelectedWindow(e.target.value)}
            className="h-11 px-4 rounded-xl border bg-muted/50 border-border/40 text-sm font-bold focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
          >
            <option value="1h">1h</option>
            <option value="24h">24h</option>
            <option value="7d">7d</option>
          </select>
        </div>
      </div>

      <Tabs defaultValue="overview" className="space-y-6">
        <div className="glass rounded-2xl p-1.5 border border-border/40 inline-flex">
          <TabsList className="bg-transparent border-none gap-1">
            <TabsTrigger value="overview" className="rounded-xl data-[state=active]:glass-strong data-[state=active]:shadow-md gap-2 px-6">
              <LayoutDashboard className="w-4 h-4" />
              <span className="font-bold text-xs uppercase tracking-widest">Analytics</span>
            </TabsTrigger>
            <TabsTrigger value="quality" className="rounded-xl data-[state=active]:glass-strong data-[state=active]:shadow-md gap-2 px-6">
              <ThumbsUp className="w-4 h-4" />
              <span className="font-bold text-xs uppercase tracking-widest">Quality</span>
            </TabsTrigger>
            <TabsTrigger value="performance" className="rounded-xl data-[state=active]:glass-strong data-[state=active]:shadow-md gap-2 px-6">
              <Clock className="w-4 h-4" />
              <span className="font-bold text-xs uppercase tracking-widest">Inference</span>
            </TabsTrigger>
          </TabsList>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="h-10 w-10 border-4 border-emerald-500/20 border-t-emerald-500 animate-spin rounded-full" />
          </div>
        ) : (
          <>
            <TabsContent value="overview" className="space-y-6 animate-fade-in-up">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <MetricCard
                  title="Cumulative Cost"
                  value={metrics?.total_cost_usd}
                  unit="$"
                  description="Monthly projected cost"
                  thresholds={{ warning: 10, critical: 50 }}
                />
                <MetricCard
                  title="Avg Latency"
                  value={(metrics?.avg_latency_ms || 0) / 1000}
                  unit="s"
                  description={`p95: ${formatLatency(metrics?.p95_latency_ms || 0)}`}
                  thresholds={{ warning: 0.5, critical: 2.0 }}
                />
                <MetricCard
                  title="Total Tokens"
                  value={(metrics?.avg_prompt_tokens || 0) + (metrics?.avg_completion_tokens || 0)}
                  description="Avg tokens per interaction"
                  thresholds={{ warning: 2000, critical: 4000 }}
                />
                <MetricCard
                  title="Success Rate"
                  value={metrics?.thumbs_up_rate}
                  unit="%"
                  description="User sentiment baseline"
                  thresholds={{ warning: 0.7, critical: 0.85 }}
                  inverse
                />
              </div>

              <div className="glass-strong rounded-3xl border border-border/30 p-8 space-y-6">
                <div className="flex items-center gap-3">
                   <Zap className="w-6 h-6 text-emerald-500" />
                   <h2 className="text-xl font-black">Detailed Resource Consumption</h2>
                </div>
                <div className="grid md:grid-cols-3 gap-8">
                  <div className="space-y-4">
                    <p className="text-[10px] font-black uppercase text-muted-foreground tracking-widest">Prompt Engineering</p>
                    <div className="flex items-end gap-2">
                       <p className="text-3xl font-black">{metrics?.avg_prompt_tokens.toFixed(0)}</p>
                       <p className="text-xs text-muted-foreground pb-1 font-bold">avg tokens</p>
                    </div>
                  </div>
                  <div className="space-y-4">
                    <p className="text-[10px] font-black uppercase text-muted-foreground tracking-widest">Model Completion</p>
                    <div className="flex items-end gap-2">
                       <p className="text-3xl font-black">{metrics?.avg_completion_tokens.toFixed(0)}</p>
                       <p className="text-xs text-muted-foreground pb-1 font-bold">avg tokens</p>
                    </div>
                  </div>
                  <div className="space-y-4">
                    <p className="text-[10px] font-black uppercase text-muted-foreground tracking-widest">Economics</p>
                    <div className="flex items-end gap-2">
                       <p className="text-3xl font-black">{formatCost(metrics?.total_cost_usd || 0)}</p>
                       <p className="text-xs text-muted-foreground pb-1 font-bold">total spend</p>
                    </div>
                  </div>
                </div>
              </div>
            </TabsContent>

            <TabsContent value="quality" className="animate-fade-in-up">
               <div className="glass-strong rounded-3xl border border-border/30 p-8 text-center space-y-4 py-20">
                  <ThumbsUp className="w-12 h-12 text-blue-500 mx-auto opacity-20" />
                  <h3 className="text-xl font-black">Qualitative Feedback Analysis</h3>
                  <p className="text-muted-foreground max-w-sm mx-auto">Detailed feedback logs and flagged request analysis are being synchronized with the current inference window.</p>
               </div>
            </TabsContent>

            <TabsContent value="performance" className="animate-fade-in-up">
               <div className="glass-strong rounded-3xl border border-border/30 p-8 text-center space-y-4 py-20">
                  <Clock className="w-12 h-12 text-violet-500 mx-auto opacity-20" />
                  <h3 className="text-xl font-black">Latency & Token Efficiency</h3>
                  <p className="text-muted-foreground max-w-sm mx-auto">Advanced p99 latency heatmaps and token efficiency metrics are currently in the evaluation pipeline.</p>
               </div>
            </TabsContent>
          </>
        )}
      </Tabs>
    </div>
  )
}