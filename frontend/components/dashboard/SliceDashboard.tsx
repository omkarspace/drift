"use client"

import { cn } from "@/lib/utils"
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  RadarChart, 
  PolarGrid, 
  PolarAngleAxis, 
  PolarRadiusAxis, 
  Radar,
  Legend,
  Cell
} from "recharts"
import { Badge } from "@/components/ui/badge"
import { Info, AlertCircle, Sparkles } from "lucide-react"

interface SliceDashboardProps {
  className?: string
  timeRange?: string
}

const sliceData = [
  { group: "18-25", accuracy: 0.82, reflection: 0.12, samples: 1200 },
  { group: "26-40", accuracy: 0.89, reflection: 0.05, samples: 3500 },
  { group: "40+", accuracy: 0.85, reflection: 0.08, samples: 2100 },
  { group: "North", accuracy: 0.87, reflection: 0.03, samples: 2800 },
  { group: "South", accuracy: 0.78, reflection: 0.18, samples: 1900 },
  { group: "West", accuracy: 0.91, reflection: 0.02, samples: 2100 },
]

const radarData = [
  { subject: 'Accuracy', A: 120, B: 110, fullMark: 150 },
  { subject: 'Precision', A: 98, B: 130, fullMark: 150 },
  { subject: 'Recall', A: 86, B: 130, fullMark: 150 },
  { subject: 'F1', A: 99, B: 100, fullMark: 150 },
  { subject: 'Latent', A: 85, B: 90, fullMark: 150 },
  { subject: 'Reflection', A: 65, B: 85, fullMark: 150 },
]

export function SliceDashboard({ className, timeRange = "24h" }: SliceDashboardProps) {
  return (
    <div className={cn("space-y-4", className)}>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-card/30 backdrop-blur-sm border border-border/20 rounded-xl p-4">
        <div className="flex items-center gap-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-500/10">
            <Sparkles className="h-4 w-4 text-indigo-400" />
          </div>
          <div>
            <h2 className="text-sm font-bold tracking-tight">Fairness Monitor Active</h2>
            <p className="text-[10px] text-muted-foreground/60">{timeRange} rolling window analysis</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-emerald-500/10 border border-emerald-500/20 text-[10px] font-bold text-emerald-400 uppercase tracking-widest">
            Fairness: Stable
          </div>
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-amber-500/10 border border-amber-500/20 text-[10px] font-bold text-amber-400 uppercase tracking-widest">
            <AlertCircle className="h-3 w-3" />
            Bias: Region South
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Performance by Slice */}
        <div className="rounded-2xl border border-border/30 bg-card/40 backdrop-blur-sm p-5">
          <div className="flex flex-row items-start justify-between mb-6">
            <div>
              <h3 className="text-[13px] font-bold tracking-tight">Accuracy by Segment</h3>
              <p className="text-[10px] text-muted-foreground/50 mt-1">Model accuracy across demographic slices</p>
            </div>
          </div>
          
          <div className="h-[250px] w-full -ml-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={sliceData} layout="vertical" margin={{ left: 5, right: 30, top: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="rgba(255,255,255,0.04)" />
                <XAxis type="number" domain={[0, 1]} hide />
                <YAxis 
                  dataKey="group" 
                  type="category" 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fontSize: 9, fill: 'oklch(0.7 0.05 270)' }}
                  width={50}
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
                  formatter={(value: number) => [`${(value * 100).toFixed(1)}%`, 'Accuracy']}
                />
                <Bar dataKey="accuracy" radius={[0, 4, 4, 0]} barSize={20}>
                  {sliceData.map((entry, index) => (
                    <Cell 
                      key={`cell-${index}`} 
                      fill={entry.accuracy < 0.8 ? "oklch(0.6 0.2 20)" : "oklch(0.6 0.18 270)"} // Rose for under 0.8, Indigo for good
                      fillOpacity={0.8}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Multi-dimensional Fairness Radar */}
        <div className="rounded-2xl border border-border/30 bg-card/40 backdrop-blur-sm p-5">
          <div className="flex flex-row items-start justify-between mb-2">
            <div>
              <h3 className="text-[13px] font-bold tracking-tight">Fairness Profile</h3>
              <p className="text-[10px] text-muted-foreground/50 mt-1">Radar view of fairness vs reference</p>
            </div>
          </div>
          
          <div className="h-[280px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart cx="50%" cy="50%" outerRadius="70%" data={radarData}>
                <PolarGrid stroke="rgba(255,255,255,0.1)" strokeDasharray="3 3" />
                <PolarAngleAxis dataKey="subject" tick={{ fontSize: 9, fill: 'oklch(0.7 0.05 270)', fontWeight: 'bold' }} />
                <PolarRadiusAxis angle={30} domain={[0, 150]} tick={false} axisLine={false} />
                <Radar
                  name="Reference"
                  dataKey="A"
                  stroke="oklch(0.4 0.1 270)"
                  strokeWidth={2}
                  fill="oklch(0.4 0.1 270)"
                  fillOpacity={0.3}
                />
                <Radar
                  name="Current Mirror"
                  dataKey="B"
                  stroke="oklch(0.7 0.18 160)"
                  strokeWidth={2}
                  fill="oklch(0.7 0.18 160)"
                  fillOpacity={0.5}
                />
                <Legend 
                  iconType="circle" 
                  wrapperStyle={{ fontSize: '10px', fontWeight: 'bold' }}
                />
                <Tooltip 
                  contentStyle={{ 
                    background: 'oklch(0.15 0.01 270)', 
                    border: '1px solid rgba(255,255,255,0.1)',
                    borderRadius: '12px',
                    fontSize: '11px',
                    padding: '8px 12px',
                  }}
                  itemStyle={{ fontSize: '11px' }}
                />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  )
}