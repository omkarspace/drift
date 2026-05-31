"use client"

import { useEffect, useState } from "react"
import { Bot, Clock, DollarSign, ThumbsUp, ThumbsDown, AlertTriangle, TrendingUp, TrendingDown, Minus, Activity, LayoutDashboard, Database, Zap, ShieldAlert, Sparkles, Search } from "lucide-react"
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
  const [logs, setLogs] = useState<import('@/types/api').LLMLogEntry[]>([])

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
  }, [selectedModel])

  useEffect(() => {
    async function fetchMetrics() {
      if (!selectedModel) return
      setLoading(true)
      setError(null)
      try {
        const [metricsData, logsData] = await Promise.all([
          api.getLLMMetrics(selectedModel, selectedWindow),
          api.listLLMLogs(selectedModel, 20)
        ])
        setMetrics(metricsData)
        setLogs(logsData)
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
      <div className="bg-card border rounded-3xl border border-border/40 p-6 flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-secondary text-foreground border border-border shadow-inner">
            <Bot className="h-7 w-7" />
          </div>
          <div>
            <h1 className="text-2xl font-black tracking-tight text-foreground">Linguistic Fidelity Mirror</h1>
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground/60">
              <span className="flex items-center gap-1.5">
                <ShieldAlert className="h-3.5 w-3.5 text-foreground" /> Active Reflection
              </span>
              <span>•</span>
              <span className="flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5 text-violet-500" /> High Fidelity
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
        <div className="bg-card rounded-2xl p-1.5 border border-border/40 inline-flex">
          <TabsList className="bg-transparent border-none gap-1">
            <TabsTrigger value="overview" className="rounded-xl data-[state=active]:bg-card border data-[state=active]:shadow-md gap-2 px-6">
              <LayoutDashboard className="w-4 h-4" />
              <span className="font-bold text-xs uppercase tracking-widest">Analytics</span>
            </TabsTrigger>
            <TabsTrigger value="quality" className="rounded-xl data-[state=active]:bg-card border data-[state=active]:shadow-md gap-2 px-6">
              <ThumbsUp className="w-4 h-4" />
              <span className="font-bold text-xs uppercase tracking-widest">Quality</span>
            </TabsTrigger>
            <TabsTrigger value="performance" className="rounded-xl data-[state=active]:bg-card border data-[state=active]:shadow-md gap-2 px-6">
              <Clock className="w-4 h-4" />
              <span className="font-bold text-xs uppercase tracking-widest">Inference</span>
            </TabsTrigger>
          </TabsList>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="h-10 w-10 border-4 border-border border-t-emerald-500 animate-spin rounded-full" />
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
                  title="Total Requests"
                  value={metrics?.total_requests}
                  unit=""
                  description="Inference window volume"
                  aria-label={`Total requests: ${metrics?.total_requests}`}
                />
                <MetricCard
                  title="Mirror Score"
                  value={metrics?.avg_fidelity_score}
                  unit=""
                  description="Aggregate Linguistic Fidelity"
                  thresholds={{ warning: 0.85, critical: 0.7 }}
                  inverse
                  aria-label={`Mirror Score: ${metrics?.avg_fidelity_score}`}
                />
                <MetricCard
                  title="Usage Economics"
                  value={metrics?.total_cost_usd}
                  unit="$"
                  description="Normalized model cost"
                  thresholds={{ warning: 10, critical: 50 }}
                  aria-label={`Total cost: $${metrics?.total_cost_usd}`}
                />
              </div>

              <div className="bg-card border rounded-3xl border border-border/30 p-8 space-y-6">
                <div className="flex items-center gap-3">
                   <Zap className="w-6 h-6 text-foreground" />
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

            <TabsContent value="quality" className="animate-fade-in-up space-y-6">
               <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {Object.entries(metrics?.distortions_count || {}).map(([type, count]) => (
                    <div key={type} 
                      className="bg-card border rounded-3xl border border-border/30 p-6 flex items-center justify-between"
                      role="status"
                      aria-label={`${type} distortion count: ${count}`}
                    >
                      <div>
                        <p className="text-[10px] font-black uppercase text-muted-foreground tracking-widest mb-1">{type}</p>
                        <p className="text-2xl font-black">{count}</p>
                      </div>
                      <div className={`h-10 w-10 rounded-xl flex items-center justify-center ${count > 0 ? 'bg-red-500/10 text-red-500' : 'bg-secondary text-foreground'}`}>
                        {count > 0 ? <AlertTriangle className="w-5 h-5" /> : <ShieldAlert className="w-5 h-5" />}
                      </div>
                    </div>
                  ))}
               </div>
               
               <div className="bg-card border rounded-3xl border border-border/30 p-8 space-y-4">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-xl font-black italic tracking-tight">Reflexive Inference Log</h3>
                    <Badge variant="outline" className="font-bold">{logs.length} Recent Reflections</Badge>
                  </div>
                  
                  <div className="space-y-4 max-h-[600px] overflow-y-auto pr-2 custom-scrollbar">
                    {logs.length > 0 ? (
                      logs.map((log) => (
                        <div key={log.id} className="bg-card rounded-2xl border border-border/20 p-4 hover:border-border/60 transition-colors">
                          <div className="flex items-start justify-between gap-4 mb-2">
                            <div className="flex items-center gap-2">
                              <Badge className={log.fidelity_score < 0.8 ? "bg-red-500/10 text-red-500 border-red-500/20" : "bg-secondary text-foreground border-border"}>
                                {log.fidelity_score.toFixed(2)} Score
                              </Badge>
                              <span className="text-[10px] font-bold text-muted-foreground uppercase">{log.provider} • {new Date(log.created_at).toLocaleTimeString()}</span>
                            </div>
                            <div className="flex gap-1">
                              {log.distortions.map((d, i) => (
                                <Badge key={i} variant="outline" className="text-[9px] text-red-400 border-red-400/20">{d}</Badge>
                              ))}
                            </div>
                          </div>
                          <div className="grid md:grid-cols-2 gap-4 text-sm font-medium">
                            <div className="bg-muted rounded-xl p-3 border border-border">
                              <p className="text-[9px] uppercase text-muted-foreground/60 mb-1 font-black">Prompt Reflection</p>
                              <p className="line-clamp-2 italic">&ldquo;{log.prompt_hash ? 'Hashed Content' : 'Raw Content Trace'}&rdquo;</p>
                            </div>
                            <div className="bg-primary/5 rounded-xl p-3 border border-emerald-500/10">
                              <p className="text-[9px] uppercase text-foreground/60 mb-1 font-black">Model Response</p>
                              <p className="line-clamp-2">&ldquo;{log.response_hash ? 'Hashed Content' : 'Raw Content Trace'}&rdquo;</p>
                            </div>
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="text-center py-10 opacity-40">
                        <Search className="w-10 h-10 mx-auto mb-2" />
                        <p className="text-sm font-bold">No active reflections detected.</p>
                      </div>
                    )}
                  </div>
               </div>
            </TabsContent>

            <TabsContent value="performance" className="animate-fade-in-up">
               <div className="bg-card border rounded-3xl border border-border/30 p-8 text-center space-y-4 py-20">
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