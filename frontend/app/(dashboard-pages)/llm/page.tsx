"use client"

import { useEffect, useState } from "react"
import { Bot, Clock, DollarSign, ThumbsUp, ThumbsDown, AlertTriangle, TrendingUp, TrendingDown, Minus, Activity, LayoutDashboard, Database, Zap, ShieldAlert, Sparkles, Search } from "lucide-react"
import { api, type LLMMetricsResponse } from "@/lib/api"
import { MetricCard } from "@/components/dashboard/MetricCard"
import { cn } from "@/lib/utils"

export default function LLMPage() {
  const [selectedModel, setSelectedModel] = useState<string>("gpt-4-customer-support")
  const [selectedWindow, setSelectedWindow] = useState<string>("24h")
  const [metrics, setMetrics] = useState<LLMMetricsResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [models, setModels] = useState<string[]>([])
  const [logs, setLogs] = useState<import('@/types/api').LLMLogEntry[]>([])
  const [activeTab, setActiveTab] = useState("overview")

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

  const tabs = [
    { id: "overview", label: "Analytics", icon: LayoutDashboard },
    { id: "quality", label: "Quality", icon: ThumbsUp },
    { id: "performance", label: "Inference", icon: Clock },
  ]

  return (
    <div className="space-y-6">
      {/* Premium Header */}
      <div className="glass rounded-2xl p-6 flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/5 border border-white/10 shadow-inner">
            <Bot className="h-7 w-7 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-black tracking-tight text-white">Linguistic Fidelity Mirror</h1>
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-zinc-500">
              <span className="flex items-center gap-1.5">
                <ShieldAlert className="h-3.5 w-3.5 text-zinc-400" /> Active Reflection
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
            className="bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-white text-sm font-bold focus:outline-none focus:ring-2 focus:ring-emerald-500/30 min-w-[200px]"
          >
            {displayModels.map((model) => (
              <option key={model} value={model}>{model}</option>
            ))}
          </select>
          <select
            value={selectedWindow}
            onChange={(e) => setSelectedWindow(e.target.value)}
            className="bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-white text-sm font-bold focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
          >
            <option value="1h">1h</option>
            <option value="24h">24h</option>
            <option value="7d">7d</option>
          </select>
        </div>
      </div>

      {/* Glass Tab Buttons */}
      <div className="flex gap-1 glass rounded-xl p-1 inline-flex">
        {tabs.map((tab) => {
          const Icon = tab.icon
          return (
            <button key={tab.id} onClick={() => setActiveTab(tab.id)}
              className={cn("px-4 py-2 rounded-lg text-sm font-medium transition-colors flex items-center gap-2",
                activeTab === tab.id ? "bg-emerald-400/20 text-emerald-400" : "text-zinc-500 hover:text-white"
              )}>
              <Icon className="w-4 h-4" />
              <span className="font-bold text-xs uppercase tracking-widest">{tab.label}</span>
            </button>
          )
        })}
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <div className="animate-pulse bg-white/5 rounded-full h-10 w-10" />
        </div>
      ) : (
        <>
          {activeTab === "overview" && (
            <div className="space-y-6 animate-fade-in-up">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <MetricCard
                  title="Cumulative Cost"
                  value={metrics?.total_cost_usd ?? null}
                  unit="$"
                  description="Monthly projected cost"
                  thresholds={{ warning: 10, critical: 50 }}
                />
                <MetricCard
                  title="Total Requests"
                  value={metrics?.total_requests ?? null}
                  unit=""
                  description="Inference window volume"
                />
                <MetricCard
                  title="Mirror Score"
                  value={metrics?.avg_fidelity_score ?? null}
                  unit=""
                  description="Aggregate Linguistic Fidelity"
                  thresholds={{ warning: 0.85, critical: 0.7 }}
                  inverse
                />
                <MetricCard
                  title="Usage Economics"
                  value={metrics?.total_cost_usd ?? null}
                  unit="$"
                  description="Normalized model cost"
                  thresholds={{ warning: 10, critical: 50 }}
                />
              </div>

              <div className="glass rounded-2xl p-6 space-y-6">
                <div className="flex items-center gap-3">
                   <Zap className="w-6 h-6 text-zinc-400" />
                   <h2 className="text-xl font-black text-white">Detailed Resource Consumption</h2>
                </div>
                <div className="grid md:grid-cols-3 gap-8">
                  <div className="space-y-4">
                    <p className="text-[10px] font-black uppercase text-zinc-500 tracking-widest">Prompt Engineering</p>
                    <div className="flex items-end gap-2">
                       <p className="text-3xl font-black text-white">{metrics?.avg_prompt_tokens.toFixed(0)}</p>
                       <p className="text-xs text-zinc-500 pb-1 font-bold">avg tokens</p>
                    </div>
                  </div>
                  <div className="space-y-4">
                    <p className="text-[10px] font-black uppercase text-zinc-500 tracking-widest">Model Completion</p>
                    <div className="flex items-end gap-2">
                       <p className="text-3xl font-black text-white">{metrics?.avg_completion_tokens.toFixed(0)}</p>
                       <p className="text-xs text-zinc-500 pb-1 font-bold">avg tokens</p>
                    </div>
                  </div>
                  <div className="space-y-4">
                    <p className="text-[10px] font-black uppercase text-zinc-500 tracking-widest">Economics</p>
                    <div className="flex items-end gap-2">
                       <p className="text-3xl font-black text-white">{formatCost(metrics?.total_cost_usd || 0)}</p>
                       <p className="text-xs text-zinc-500 pb-1 font-bold">total spend</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === "quality" && (
            <div className="animate-fade-in-up space-y-6">
               <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {Object.entries(metrics?.distortions_count || {}).map(([type, count]) => (
                    <div key={type}
                      className="glass rounded-2xl p-6 flex items-center justify-between"
                      role="status"
                      aria-label={`${type} distortion count: ${count}`}
                    >
                      <div>
                        <p className="text-[10px] font-black uppercase text-zinc-500 tracking-widest mb-1">{type}</p>
                        <p className="text-2xl font-black text-white">{count}</p>
                      </div>
                      <div className={cn("h-10 w-10 rounded-xl flex items-center justify-center", count > 0 ? 'bg-red-500/10 text-red-500' : 'bg-white/5 text-zinc-400')}>
                        {count > 0 ? <AlertTriangle className="w-5 h-5" /> : <ShieldAlert className="w-5 h-5" />}
                      </div>
                    </div>
                  ))}
               </div>

               <div className="glass rounded-2xl p-6 space-y-4">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-xl font-black italic tracking-tight text-white">Reflexive Inference Log</h3>
                    <span className="px-2 py-0.5 rounded-full text-xs font-medium border bg-zinc-500/20 text-zinc-400 border-zinc-500/30">{logs.length} Recent Reflections</span>
                  </div>

                  <div className="space-y-4 max-h-[600px] overflow-y-auto pr-2 custom-scrollbar">
                    {logs.length > 0 ? (
                      logs.map((log) => (
                        <div key={log.id} className="glass rounded-2xl p-4 hover:border-white/20 transition-colors border border-white/5">
                          <div className="flex items-start justify-between gap-4 mb-2">
                            <div className="flex items-center gap-2">
                              <span className={cn("px-2 py-0.5 rounded-full text-xs font-medium border", log.fidelity_score < 0.8 ? "bg-red-500/20 text-red-500 border-red-500/30" : "bg-zinc-500/20 text-zinc-300 border-zinc-500/30")}>
                                {log.fidelity_score.toFixed(2)} Score
                              </span>
                              <span className="text-[10px] font-bold text-zinc-500 uppercase">{log.provider} • {new Date(log.created_at).toLocaleTimeString()}</span>
                            </div>
                            <div className="flex gap-1">
                              {log.distortions.map((d, i) => (
                                <span key={i} className="px-2 py-0.5 rounded-full text-xs font-medium border bg-red-500/20 text-red-500 border-red-500/30">{d}</span>
                              ))}
                            </div>
                          </div>
                          <div className="grid md:grid-cols-2 gap-4 text-sm font-medium">
                            <div className="bg-white/5 rounded-xl p-3 border border-white/10">
                              <p className="text-[9px] uppercase text-zinc-500 mb-1 font-black">Prompt Reflection</p>
                              <p className="line-clamp-2 italic text-zinc-300">&ldquo;{log.prompt_hash ? 'Hashed Content' : 'Raw Content Trace'}&rdquo;</p>
                            </div>
                            <div className="bg-emerald-500/5 rounded-xl p-3 border border-emerald-500/10">
                              <p className="text-[9px] uppercase text-zinc-400 mb-1 font-black">Model Response</p>
                              <p className="line-clamp-2 text-zinc-300">&ldquo;{log.response_hash ? 'Hashed Content' : 'Raw Content Trace'}&rdquo;</p>
                            </div>
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="text-center py-10 opacity-40">
                        <Search className="w-10 h-10 mx-auto mb-2 text-zinc-500" />
                        <p className="text-sm font-bold text-zinc-400">No active reflections detected.</p>
                      </div>
                    )}
                  </div>
               </div>
            </div>
          )}

          {activeTab === "performance" && (
            <div className="animate-fade-in-up">
               <div className="glass rounded-2xl p-6 text-center space-y-4 py-20">
                  <Clock className="w-12 h-12 text-violet-500 mx-auto opacity-20" />
                  <h3 className="text-xl font-black text-white">Latency & Token Efficiency</h3>
                  <p className="text-zinc-500 max-w-sm mx-auto">Advanced p99 latency heatmaps and token efficiency metrics are currently in the evaluation pipeline.</p>
               </div>
            </div>
          )}
        </>
      )}
    </div>
  )
}
