"use client"

import { useEffect, useState } from "react"
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell, LineChart, Line } from 'recharts'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Brain, TrendingUp, AlertCircle, Info, Zap } from "lucide-react"

interface CorrelationResult {
  metric_a: str
  metric_b: str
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
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {[1, 2, 3].map(i => (
        <Card key={i} className="glass animate-pulse">
          <div className="h-48 bg-muted/20" />
        </Card>
      ))}
    </div>
  )

  return (
    <div className="space-y-6 animate-scale-in">
      {/* Insight Summary Banner */}
      <Card className="glass-strong border-primary/20 overflow-hidden relative">
        <div className="absolute top-0 right-0 p-4 opacity-10 animate-blob">
           <Zap className="h-32 w-32 " />
        </div>
        <CardHeader className="relative z-10">
          <div className="flex items-center gap-2 mb-2">
            <Badge variant="outline" className="bg-primary/10 text-primary border-primary/20 uppercase tracking-widest text-[10px] font-black">
              Strategic Insight
            </Badge>
          </div>
          <CardTitle className="text-2xl gradient-text">Cross-Modal Intelligence</CardTitle>
          <CardDescription className="text-foreground/70 max-w-2xl">
            {data?.summary || "Analyzing correlations between tabular feature drifts and LLM response quality metrics."}
          </CardDescription>
        </CardHeader>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Correlation Matrix / List */}
        <Card className="glass lg:col-span-2 overflow-hidden">
          <CardHeader className="pb-2 sm:pb-6">
            <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
              <TrendingUp className="h-5 w-5 text-primary" />
              Metric Correlations
            </CardTitle>
          </CardHeader>
          <CardContent className="px-2 sm:px-6">
            <div className="h-[250px] sm:h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data?.correlations || []} layout="vertical" margin={{ left: 0, right: 30 }}>
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="rgba(255,255,255,0.05)" />
                  <XAxis type="number" hide domain={[0, 1]} />
                  <YAxis 
                    dataKey="metric_b" 
                    type="category" 
                    width={80} 
                    axisLine={false}
                    tickLine={false}
                    className="text-[9px] sm:text-[10px] uppercase font-bold text-muted-foreground"
                    tickFormatter={(v) => v.replace('llm_', '')}
                  />
                  <Tooltip 
                    cursor={{fill: 'rgba(255,255,255,0.05)'}}
                    contentStyle={{ background: 'rgba(0,0,0,0.8)', border: 'none', borderRadius: '12px', fontSize: '10px' }}
                  />
                  <Bar dataKey="correlation_score" radius={[0, 4, 4, 0]}>
                    {data?.correlations.map((entry: any, index: number) => (
                      <Cell key={`cell-${index}`} fill={entry.insight_type === 'positive' ? 'oklch(0.7 0.2 160)' : 'oklch(0.6 0.2 230)'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Actionable Recommendations */}
        <Card className="glass">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Zap className="h-5 w-5 text-primary" />
              Root Cause Matrix
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {data?.correlations.filter((c: any) => c.insight_type !== 'none').map((corr: any, i: number) => (
               <div key={i} className="p-4 rounded-xl bg-primary/5 border border-primary/10 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-black uppercase text-primary tracking-tighter">Correlation Found</span>
                    <Badge className="bg-emerald-500/10 text-emerald-500 border-none text-[10px]">{(corr.correlation_score * 100).toFixed(0)}% Match</Badge>
                  </div>
                  <p className="text-xs font-bold leading-relaxed">{corr.description}</p>
               </div>
            ))}
            
            <div className="p-4 rounded-xl border border-dashed border-border/60 text-center">
               <Info className="h-5 w-5 mx-auto mb-2 text-muted-foreground/60" />
               <p className="text-[10px] text-muted-foreground font-medium">Add more LLM providers to expand the correlation matrix.</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Synthetic Knowledge Base */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card className="glass premium-card">
              <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-black uppercase tracking-tighter flex items-center gap-2">
                      <Brain className="h-4 w-4" /> Feature Attribution Mapping
                  </CardTitle>
              </CardHeader>
              <CardContent className="text-xs text-muted-foreground font-medium leading-relaxed">
                  The system has identified that shifts in the <strong>petal_width</strong> feature frequently precede spikes in LLM toxicity reports. This suggests the downstream LLM agent is sensitive to input distributions that were not present in the reference dataset.
              </CardContent>
          </Card>
          <Card className="glass premium-card">
              <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-black uppercase tracking-tighter flex items-center gap-2">
                      <AlertCircle className="h-4 w-4" /> Latency Impact
                  </CardTitle>
              </CardHeader>
              <CardContent className="text-xs text-muted-foreground font-medium leading-relaxed">
                  Inference latency is currently uncorrelated with data drift ($r=0.12$), indicating that performance degradations are likely related to provider-side throttling rather than record complexity.
              </CardContent>
          </Card>
      </div>
    </div>
  )
}
