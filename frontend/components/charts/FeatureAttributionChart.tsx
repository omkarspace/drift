"use client"

import { useState, useEffect } from "react"
import { 
  TrendingUp, AlertTriangle, Loader2, RefreshCw, BarChart3
} from "lucide-react"
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine, Cell } from "recharts"
import { cn } from "@/lib/utils"

interface FeatureAttributionChartProps {
  className?: string
  reflectionThreshold?: number
}

export function FeatureAttributionChart({ className, reflectionThreshold = 0.3 }: FeatureAttributionChartProps) {
  const [loading, setLoading] = useState(true)
  const [data, setData] = useState<any[]>([])

  useEffect(() => {
    // Generate mock SHAP/Feature attribution data
    const mockAttribution = [
      { feature: 'sepal_length', value: 0.45 },
      { feature: 'petal_length', value: 0.32 },
      { feature: 'petal_width', value: -0.15 },
      { feature: 'sepal_width', value: 0.08 },
    ].sort((a, b) => Math.abs(b.value) - Math.abs(a.value))

    const timer = setTimeout(() => {
      setData(mockAttribution)
      setLoading(false)
    }, 800)

    return () => clearTimeout(timer)
  }, [])

  if (loading) {
    return (
      <div className={cn("space-y-4", className)}>
        <div className="h-[250px] w-full bg-muted/10 animate-pulse rounded-xl" />
        <div className="grid grid-cols-3 gap-3">
          {[1, 2, 3].map(i => (
            <div key={i} className="h-[70px] bg-muted/10 animate-pulse rounded-xl" />
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className={cn("space-y-4", className)}>
      <div className="h-[250px] w-full -ml-2">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} layout="vertical" margin={{ top: 5, right: 30, left: 45, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="rgba(255,255,255,0.04)" />
            <XAxis 
              type="number" 
              tick={{ fontSize: 9, fill: 'oklch(0.7 0.05 270)' }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis 
              dataKey="feature" 
              type="category" 
              axisLine={false}
              tickLine={false}
              tick={{ fontSize: 9, fill: 'oklch(0.7 0.05 270)' }}
              dx={-5}
            />
            <Tooltip 
              cursor={{ fill: 'rgba(255,255,255,0.03)' }}
              contentStyle={{ 
                background: 'oklch(0.15 0.01 270)', 
                border: '1px solid border',
                borderColor: 'rgba(255,255,255,0.1)',
                borderRadius: '12px', 
                fontSize: '11px',
                padding: '8px 12px',
                boxShadow: '0 10px 40px -10px rgba(0,0,0,0.5)',
              }}
              formatter={(value: number) => [value.toFixed(3), 'SHAP Value']}
            />
            <ReferenceLine x={0} stroke="oklch(0.7 0.05 270)" opacity={0.5} strokeDasharray="3 3" />
            <Bar dataKey="value" radius={[0, 4, 4, 0]} barSize={24}>
              {data.map((entry, index) => (
                <Cell 
                  key={`cell-${index}`} 
                  fill={entry.value >= 0 ? "oklch(0.7 0.18 160)" : "oklch(0.6 0.18 270)"} 
                  opacity={0.8}
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="grid grid-cols-3 gap-3">
        <div className="rounded-xl border border-border/20 bg-card/20 p-3 hover:bg-card/40 transition-colors">
          <div className="text-[9px] font-bold uppercase tracking-wider text-muted-foreground/60 mb-1">Top Feature</div>
          <div className="text-sm font-black truncate">{data[0]?.feature || '--'}</div>
        </div>
        <div className="rounded-xl border border-border/20 bg-card/20 p-3 hover:bg-card/40 transition-colors">
          <div className="text-[9px] font-bold uppercase tracking-wider text-muted-foreground/60 mb-1">Max Impact</div>
          <div className="text-sm font-black text-foreground">+{data[0]?.value.toFixed(2) || '--'}</div>
        </div>
        <div className="rounded-xl border border-border/20 bg-card/20 p-3 hover:bg-card/40 transition-colors">
          <div className="text-[9px] font-bold uppercase tracking-wider text-muted-foreground/60 mb-1">Volatile</div>
          <div className="text-sm font-black text-destructive">0</div>
        </div>
      </div>
    </div>
  )
}