"use client"

import { useState } from "react"
import { 
  TrendingUp, AlertTriangle, Loader2, RefreshCw, ShieldAlert, BarChart3
} from "lucide-react"
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine, Cell } from "recharts"
import { cn } from "@/lib/utils"

interface FeatureAttributionChartProps {
  className?: string
  driftThreshold?: number
}

interface FeatureDriftData {
  feature_drift: Record<string, number>
  avg_drift: number
  most_drifted: string
  features_above_threshold: string[]
  unstable_features: string[]
}

export function FeatureAttributionChart({ className, driftThreshold = 0.3 }: FeatureAttributionChartProps) {
  const [loading, setLoading] = useState(false)

  return (
    <div className={cn("space-y-4", className)}>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <TrendingUp className="h-5 w-5 text-primary" />
          <h2 className="text-lg font-semibold">Feature Attribution Drift</h2>
        </div>
      </div>

      <div className="p-4 border rounded-lg bg-card">
        <p className="text-sm text-muted-foreground text-center py-8">
          No feature attribution data available
        </p>
      </div>

      <div className="grid grid-cols-3 gap-3">
        <div className="p-3 border rounded-lg bg-card">
          <div className="text-xs text-muted-foreground mb-1">Avg Drift</div>
          <div className="text-xl font-bold">--</div>
        </div>
        <div className="p-3 border rounded-lg bg-card">
          <div className="text-xs text-muted-foreground mb-1">Most Drifted</div>
          <div className="text-xl font-bold">--</div>
        </div>
        <div className="p-3 border rounded-lg bg-card">
          <div className="text-xs text-muted-foreground mb-1">Unstable</div>
          <div className="text-xl font-bold">0</div>
        </div>
      </div>
    </div>
  )
}