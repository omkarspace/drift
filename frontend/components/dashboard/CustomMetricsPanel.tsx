"use client"

import { useState } from "react"
import { cn } from "@/lib/utils"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { 
  Plus, 
  Settings2, 
  Trash2, 
  Activity, 
  Calculator, 
  Target,
  ChevronRight,
  Sparkles
} from "lucide-react"

interface CustomMetric {
  id: string
  name: string
  formula: string
  value: string
  status: 'normal' | 'warning' | 'critical'
}

const initialMetrics: CustomMetric[] = [
  { id: '1', name: 'Recall @ Top 10%', formula: 'count(is_correct where percentile <= 0.1) / count(is_positive)', value: '0.92', status: 'normal' },
  { id: '2', name: 'Inference Cost / 1k', formula: 'sum(inference_cost) / count(*) * 1000', value: '$0.42', status: 'normal' },
  { id: '3', name: 'High Confidence Error Rate', formula: 'count(error where confidence > 0.95) / count(*)', value: '0.04', status: 'warning' },
]

export function CustomMetricsPanel({ className }: { className?: string }) {
  const [metrics, setMetrics] = useState<CustomMetric[]>(initialMetrics)

  return (
    <div className={cn("space-y-6 animate-fade-in-up", className)}>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Custom SQL Metrics</h2>
          <p className="text-muted-foreground text-sm">Define domain-specific metrics using SQL-like expressions.</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" className="gap-2">
            <Calculator className="h-4 w-4" />
            Formula Guide
          </Button>
          <Button size="sm" className="gap-2">
            <Plus className="h-4 w-4" />
            Add Metric
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {metrics.map((metric) => (
          <Card key={metric.id} className="bg-card border bg-card border group border-primary/5">
            <CardHeader className="pb-3 flex flex-row items-start justify-between space-y-0">
              <div className="space-y-1">
                <CardTitle className="text-base font-semibold">{metric.name}</CardTitle>
                <code className="text-[10px] text-muted-foreground/60 bg-muted/30 px-1.5 py-0.5 rounded block truncate max-w-[180px]">
                  {metric.formula}
                </code>
              </div>
              <Badge 
                variant="outline" 
                className={cn(
                  "capitalize",
                  metric.status === 'normal' ? "text-foreground bg-secondary border-border" :
                  metric.status === 'warning' ? "text-muted-foreground bg-secondary border-border" :
                  "text-destructive bg-destructive/10 border-destructive/20"
                )}
              >
                {metric.status}
              </Badge>
            </CardHeader>
            <CardContent>
              <div className="flex items-end justify-between">
                <div className="text-3xl font-bold tracking-tight">
                  {metric.value}
                </div>
                <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground">
                    <Settings2 className="h-4 w-4" />
                  </Button>
                  <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:text-destructive">
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
              <div className="mt-4 pt-4 border-t border-border/20 flex items-center justify-between text-xs text-muted-foreground">
                <div className="flex items-center gap-1.5">
                  <Activity className="h-3.5 w-3.5" />
                  <span>Updates every 5m</span>
                </div>
                <div className="flex items-center gap-1 text-primary hover:underline cursor-pointer font-medium">
                  View Trends
                  <ChevronRight className="h-3 w-3" />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}

        {/* Empty State / Add Card */}
        <Card className="border-dashed flex flex-col items-center justify-center p-8 bg-transparent transition-colors hover:bg-muted/30 cursor-pointer group min-h-[180px]">
          <div className="h-10 w-10 rounded-full bg-primary/5 flex items-center justify-center border border-dashed border-primary/20 group-hover:bg-primary/10 transition-colors">
            <Plus className="h-5 w-5 text-primary" />
          </div>
          <p className="mt-3 text-sm font-medium text-muted-foreground">Create New Metric</p>
        </Card>
      </div>

      {/* Advanced Prediction Monitoring Section (Filler) */}
      <Card className="bg-card border bg-card border border-emerald-500/10 overflow-hidden relative">
        <div className="absolute top-0 right-0 p-4 opacity-5">
          <Sparkles className="h-24 w-24" />
        </div>
        <CardContent className="p-8">
          <div className="flex flex-col md:flex-row items-center gap-8">
            <div className="flex-1 space-y-4 text-center md:text-left">
              <Badge className="bg-secondary text-foreground border-border">AI Insight</Badge>
              <h3 className="text-2xl font-bold">Smart Feature Correlation</h3>
              <p className="text-muted-foreground">
                We&rsquo;ve detected a high correlation between <span className="text-foreground font-medium">user_latency</span> and <span className="text-destructive font-medium">prediction_error</span> in the last 2 hours.
              </p>
              <div className="flex items-center gap-4 justify-center md:justify-start">
                <Button size="sm" className="rounded-full px-6">Investigate Spike</Button>
                <Button variant="link" size="sm" className="text-muted-foreground">Ignore Insight</Button>
              </div>
            </div>
            <div className="flex h-32 w-full md:w-48 items-center justify-center rounded-2xl bg-muted/30 border border-border/50">
               <Target className="h-12 w-12 text-muted-foreground animate-pulse" />
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}