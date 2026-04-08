"use client"

import { cn } from "@/lib/utils"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  Legend
} from "recharts"
import { ArrowRight, Trophy, Zap, AlertCircle } from "lucide-react"

interface ABTestDashboardProps {
  className?: string
}

const compareData = [
  { time: '00:00', modelA: 0.85, modelB: 0.82 },
  { time: '04:00', modelA: 0.84, modelB: 0.85 },
  { time: '08:00', modelA: 0.86, modelB: 0.88 },
  { time: '12:00', modelA: 0.82, modelB: 0.91 },
  { time: '16:00', modelA: 0.83, modelB: 0.93 },
  { time: '20:00', modelA: 0.85, modelB: 0.92 },
  { time: '23:59', modelA: 0.84, modelB: 0.94 },
]

export function ABTestDashboard({ className }: ABTestDashboardProps) {
  return (
    <div className={cn("space-y-6 animate-fade-in-up", className)}>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Champion vs Challenger</h2>
          <p className="text-muted-foreground text-sm">Real-time A/B testing between production and candidate models.</p>
        </div>
        <div className="flex items-center gap-2">
          <Button size="sm" variant="outline" className="gap-2">
            <Zap className="h-4 w-4" />
            New Experiment
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Model A Card */}
        <Card className="premium-card glass border-emerald-500/20">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <Badge variant="outline" className="bg-emerald-500/10 text-emerald-500">Champion</Badge>
              <span className="text-xs text-muted-foreground">Traffic: 70%</span>
            </div>
            <CardTitle className="text-xl mt-2">XGBoost-v2.1</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-end justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Accuracy</p>
                  <p className="text-3xl font-bold">84.2%</p>
                </div>
                <div className="text-right">
                  <p className="text-sm text-muted-foreground">Latency</p>
                  <p className="text-lg font-semibold">45ms</p>
                </div>
              </div>
              <div className="h-1.5 w-full bg-muted rounded-full overflow-hidden">
                <div className="h-full bg-emerald-500 w-[84%]" />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Comparison Stats */}
        <div className="flex flex-col items-center justify-center gap-4 py-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 border border-primary/20">
            <Trophy className="h-6 w-6 text-primary" />
          </div>
          <div className="text-center">
            <p className="text-sm font-medium">Model B is Winning</p>
            <p className="text-2xl font-bold text-emerald-400">+11.8%</p>
            <p className="text-xs text-muted-foreground mt-1">Statistical Significance: 99.2%</p>
          </div>
          <Button size="sm" className="w-full max-w-[200px] gap-2">
            Promote Model B
            <ArrowRight className="h-4 w-4" />
          </Button>
        </div>

        {/* Model B Card */}
        <Card className="premium-card glass-strong border-primary/20 bg-primary/5">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <Badge variant="outline" className="bg-primary/20 text-primary border-primary/30">Challenger</Badge>
              <span className="text-xs text-muted-foreground">Traffic: 30%</span>
            </div>
            <CardTitle className="text-xl mt-2">LightGBM-v3.0-RC1</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-end justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Accuracy</p>
                  <p className="text-3xl font-bold text-emerald-400">94.1%</p>
                </div>
                <div className="text-right">
                  <p className="text-sm text-muted-foreground">Latency</p>
                  <p className="text-lg font-semibold">32ms</p>
                </div>
              </div>
              <div className="h-1.5 w-full bg-muted rounded-full overflow-hidden">
                <div className="h-full bg-primary w-[94%]" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Comparison Chart */}
      <Card className="premium-card glass-strong">
        <CardHeader>
          <CardTitle className="text-lg font-semibold">Performance Convergence</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={compareData}>
                <defs>
                  <linearGradient id="colorA" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="rgba(16, 185, 129, 0.3)" />
                    <stop offset="95%" stopColor="rgba(16, 185, 129, 0)" />
                  </linearGradient>
                  <linearGradient id="colorB" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="rgba(6, 182, 212, 0.3)" />
                    <stop offset="95%" stopColor="rgba(6, 182, 212, 0)" />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,255,255,0.05)" />
                <XAxis 
                  dataKey="time" 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fontSize: 12, opacity: 0.5 }}
                />
                <YAxis 
                  domain={[0.7, 1]} 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fontSize: 12, opacity: 0.5 }}
                  tickFormatter={(val) => `${(val * 100).toFixed(0)}%`}
                />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: 'rgba(0,0,0,0.8)', 
                    border: '1px solid rgba(255,255,255,0.1)',
                    borderRadius: '12px'
                  }}
                />
                <Legend />
                <Area 
                  type="monotone" 
                  dataKey="modelA" 
                  name="Champion (A)"
                  stroke="#10b981" 
                  fillOpacity={1} 
                  fill="url(#colorA)" 
                  strokeWidth={2}
                />
                <Area 
                  type="monotone" 
                  dataKey="modelB" 
                  name="Challenger (B)"
                  stroke="#06b6d4" 
                  fillOpacity={1} 
                  fill="url(#colorB)" 
                  strokeWidth={3}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}