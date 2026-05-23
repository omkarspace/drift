"use client"

import { useState, useEffect } from "react"
import { BarChart3, AlertTriangle, Loader2, RefreshCw } from "lucide-react"
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from "recharts"
import { cn } from "@/lib/utils"

interface PredictionDistributionProps {
  className?: string
}

const CLASS_LABELS: Record<string, string> = { "0": "setosa", "1": "versicolor", "2": "virginica" }

export function PredictionDistribution({ className }: PredictionDistributionProps) {
  const [data, setData] = useState<{
    classes: string[]
    reference_distribution: Record<string, number>
    current_distribution: Record<string, number>
    kl_divergence: number
    entropy: number
    class_imbalance_ratio: number
    imbalance_warning: boolean
  } | null>(null)
  const [loading, setLoading] = useState(true)

  const fetchDistribution = async () => {
    setLoading(true)
    try {
      await new Promise(resolve => setTimeout(resolve, 800))
      setData({
        classes: ["0", "1", "2"],
        reference_distribution: { "0": 33, "1": 33, "2": 34 },
        current_distribution: { "0": 28, "1": 35, "2": 37 },
        kl_divergence: 0.0234,
        entropy: 1.584,
        class_imbalance_ratio: 1.32,
        imbalance_warning: false,
      })
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchDistribution() }, [])

  if (loading || !data) {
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

  const chartData = data.classes.map(cls => ({
    name: CLASS_LABELS[cls] || `Class ${cls}`,
    Reference: data.reference_distribution[cls] || 0,
    Mirror: data.current_distribution[cls] || 0,
  }))

  return (
    <div className={cn("space-y-4", className)}>
      <div className="h-[250px] w-full -ml-4">
         <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,255,255,0.04)" />
              <XAxis 
                dataKey="name" 
                axisLine={false} 
                tickLine={false} 
                tick={{ fontSize: 9, fill: 'oklch(0.7 0.05 270)', textTransform: 'capitalize' }}
                dy={10}
              />
              <YAxis 
                axisLine={false} 
                tickLine={false} 
                tick={{ fontSize: 9, fill: 'oklch(0.7 0.05 270)' }}
                dx={-10}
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
                formatter={(value: number) => [`${value}%`]}
              />
              <Legend 
                verticalAlign="top" 
                align="right" 
                iconType="circle" 
                iconSize={8}
                wrapperStyle={{ fontSize: '10px', fontWeight: 'bold', paddingTop: '10px' }}
              />
              <Bar dataKey="Reference" fill="oklch(0.4 0.1 270)" radius={[4, 4, 0, 0]} barSize={32} opacity={0.6} />
              <Bar dataKey="Mirror" fill="oklch(0.7 0.18 160)" radius={[4, 4, 0, 0]} barSize={32} />
            </BarChart>
         </ResponsiveContainer>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="rounded-xl border border-border/20 bg-card/20 p-3 hover:bg-card/40 transition-colors">
          <div className="text-[9px] font-bold uppercase tracking-wider text-muted-foreground/60 mb-1">KL Divergence</div>
          <div className={cn("text-lg font-black truncate", data.kl_divergence > 0.1 ? "text-destructive" : data.kl_divergence > 0.05 ? "text-muted-foreground" : "text-foreground")}>
            {data.kl_divergence.toFixed(4)}
          </div>
          <div className="text-[9px] text-muted-foreground mt-0.5">{data.kl_divergence > 0.1 ? "Significant Displacement" : data.kl_divergence > 0.05 ? "Moderate Shift" : "High Fidelity"}</div>
        </div>
        <div className="rounded-xl border border-border/20 bg-card/20 p-3 hover:bg-card/40 transition-colors">
          <div className="text-[9px] font-bold uppercase tracking-wider text-muted-foreground/60 mb-1">Mirror Entropy</div>
          <div className="text-lg font-black truncate">{data.entropy.toFixed(4)}</div>
          <div className="text-[9px] text-muted-foreground mt-0.5">Distribution diversity</div>
        </div>
        <div className="rounded-xl border border-border/20 bg-card/20 p-3 hover:bg-card/40 transition-colors">
          <div className="text-[9px] font-bold uppercase tracking-wider text-muted-foreground/60 mb-1">Imbalance Ratio</div>
          <div className={cn("text-lg font-black truncate", data.class_imbalance_ratio > 5 ? "text-destructive" : data.class_imbalance_ratio > 3 ? "text-muted-foreground" : "text-foreground")}>
            {data.class_imbalance_ratio.toFixed(1)}x
          </div>
          <div className="text-[9px] text-muted-foreground mt-0.5">Max/min class ratio</div>
        </div>
      </div>
    </div>
  )
}
