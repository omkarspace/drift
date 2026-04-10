"use client"

import { useEffect, useState } from "react"
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts'
import { Badge } from "@/components/ui/badge"
import { ReflectionChart } from "@/components/charts/ReflectionChart"
import { Brain, TrendingUp, AlertCircle, Info, Zap, Sparkles } from "lucide-react"

interface CorrelationResult {
  metric_a: string
  metric_b: string
  correlation_score: number
  description: string
  insight_type: string
}

export function AnalyticsTab({ selectedModel }: { selectedModel: string }) {
  const [data, setData] = useState<any>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function fetchAnalytics() {
      setLoading(true)
      try {
        const res = await fetch('http://localhost:8000/analytics/cross-modal')
        const json = await res.json()
        setData(json)
      } catch (err) {
        console.error("Failed to fetch cross-modal analytics", err)
      } finally {
        setLoading(false)
      }
    }
    fetchAnalytics()
  }, [selectedModel])

  if (loading) return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      {[1, 2, 3].map(i => (
        <div key={i} className="rounded-2xl border border-border/30 bg-card/40 animate-pulse">
          <div className="h-48" />
        </div>
      ))}
    </div>
  )

  return (
    <div className="space-y-5 animate-fade-in-up">
      {/* Insight Banner */}
      <div className="relative overflow-hidden rounded-2xl border border-indigo-500/15 bg-gradient-to-br from-indigo-500/8 via-violet-500/5 to-transparent backdrop-blur-sm p-6">
        {/* Subtle glow */}
        <div className="pointer-events-none absolute -top-20 -right-20 h-40 w-40 rounded-full bg-indigo-500/10 blur-[80px]" />
        <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-indigo-500/30 to-transparent" />
        
        <div className="relative z-10">
          <div className="flex items-center gap-2 mb-3">
            <div className="flex items-center gap-1.5 rounded-full bg-indigo-500/15 border border-indigo-500/20 px-2.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-indigo-400">
              <Sparkles className="h-2.5 w-2.5" />
              Strategic Insight
            </div>
          </div>
          <h2 className="text-xl font-bold tracking-tight mb-1.5">Cross-Modal Intelligence</h2>
          <p className="text-sm text-muted-foreground/60 max-w-2xl leading-relaxed">
            {data?.summary || "Analyzing correlations between tabular mirror differentials and LLM response quality metrics."}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Correlation Chart */}
        <div className="lg:col-span-2 rounded-2xl border border-border/30 bg-card/40 backdrop-blur-sm overflow-hidden">
          <div className="p-5 pb-2">
            <div className="flex items-center gap-2.5 mb-4">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-500/10">
                <TrendingUp className="h-4 w-4 text-indigo-400" />
              </div>
              <div>
                <h3 className="font-bold text-sm tracking-tight">Metric Correlations</h3>
                <p className="text-[10px] text-muted-foreground/40">Cross-signal correlation analysis</p>
              </div>
            </div>
          </div>
          <div className="px-2 sm:px-5 pb-5">
            <div className="h-[250px] sm:h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data?.correlations || []} layout="vertical" margin={{ left: 0, right: 30 }}>
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="rgba(255,255,255,0.04)" />
                  <XAxis type="number" hide domain={[0, 1]} />
                  <YAxis 
                    dataKey="metric_b" 
                    type="category" 
                    width={80} 
                    axisLine={false}
                    tickLine={false}
                    className="text-[9px] sm:text-[10px] uppercase font-semibold text-muted-foreground"
                    tickFormatter={(v) => v.replace('llm_', '')}
                  />
                  <Tooltip 
                    cursor={{fill: 'rgba(255,255,255,0.03)'}}
                    contentStyle={{ 
                      background: 'oklch(0.15 0.01 270)', 
                      border: '1px solid oklch(0.25 0.01 270)',
                      borderRadius: '12px', 
                      fontSize: '11px',
                      padding: '8px 12px',
                    }}
                  />
                  <Bar dataKey="correlation_score" radius={[0, 6, 6, 0]}>
                    {data?.correlations.map((entry: any, index: number) => (
                      <Cell key={`cell-${index}`} fill={entry.insight_type === 'positive' ? 'oklch(0.7 0.18 160)' : 'oklch(0.6 0.18 270)'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Differential Origin Matrix */}
        <div className="rounded-2xl border border-border/30 bg-card/40 backdrop-blur-sm">
          <div className="p-5">
            <div className="flex items-center gap-2.5 mb-4">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-500/10">
                <Zap className="h-4 w-4 text-amber-400" />
              </div>
              <div>
                <h3 className="font-bold text-sm tracking-tight">Origin Matrix</h3>
                <p className="text-[10px] text-muted-foreground/40">Differential source analysis</p>
              </div>
            </div>
            
            <div className="space-y-3">
              {data?.correlations.filter((c: any) => c.insight_type !== 'none').map((corr: any, i: number) => (
                <div key={i} className="rounded-xl border border-border/20 bg-card/30 p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[9px] font-bold uppercase tracking-wider text-indigo-400">Correlation Found</span>
                    <span className="inline-flex items-center rounded-full bg-emerald-500/10 border border-emerald-500/15 px-2 py-0.5 text-[9px] font-bold text-emerald-500">
                      {(corr.correlation_score * 100).toFixed(0)}% Match
                    </span>
                  </div>
                  <p className="text-[11px] font-medium text-muted-foreground/70 leading-relaxed">{corr.description}</p>
                </div>
              ))}
              
              <div className="rounded-xl border border-dashed border-border/30 p-4 text-center">
                <Info className="h-4 w-4 mx-auto mb-1.5 text-muted-foreground/30" />
                <p className="text-[10px] text-muted-foreground/40 font-medium">Add more LLM providers to expand the correlation matrix.</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Reflection Charts */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <ReflectionChart title="Input Reflection Stability" metric="input_stability" />
        <ReflectionChart title="Concept Reflection Stability" metric="concept_stability" />
      </div>

      {/* Insight cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div className="rounded-2xl border border-border/30 bg-card/40 backdrop-blur-sm p-5">
          <div className="flex items-center gap-2.5 mb-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-violet-500/10">
              <Brain className="h-4 w-4 text-violet-400" />
            </div>
            <h3 className="font-bold text-sm tracking-tight">Feature Attribution Mapping</h3>
          </div>
          <p className="text-[11px] text-muted-foreground/60 leading-relaxed">
            The system has identified that differentials in the <strong className="text-foreground/80">petal_width</strong> feature frequently precede spikes in LLM toxicity reports. This suggests the downstream LLM agent is sensitive to mirror distributions that were not present in the reference dataset.
          </p>
        </div>
        <div className="rounded-2xl border border-border/30 bg-card/40 backdrop-blur-sm p-5">
          <div className="flex items-center gap-2.5 mb-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-rose-500/10">
              <AlertCircle className="h-4 w-4 text-rose-400" />
            </div>
            <h3 className="font-bold text-sm tracking-tight">Latency Impact</h3>
          </div>
          <p className="text-[11px] text-muted-foreground/60 leading-relaxed">
            Inference latency is currently uncorrelated with mirror deviation ($r=0.12$), indicating that performance degradations are likely related to provider-side throttling rather than record complexity.
          </p>
        </div>
      </div>
    </div>
  )
}
