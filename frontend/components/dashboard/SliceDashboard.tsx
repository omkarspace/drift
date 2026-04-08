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
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Info, AlertCircle } from "lucide-react"

interface SliceDashboardProps {
  className?: string
  timeRange?: string
}

const sliceData = [
  { group: "Age: 18-25", accuracy: 0.82, drift: 0.12, samples: 1200 },
  { group: "Age: 26-40", accuracy: 0.89, drift: 0.05, samples: 3500 },
  { group: "Age: 40+", accuracy: 0.85, drift: 0.08, samples: 2100 },
  { group: "Region: North", accuracy: 0.87, drift: 0.03, samples: 2800 },
  { group: "Region: South", accuracy: 0.78, drift: 0.18, samples: 1900 },
  { group: "Region: West", accuracy: 0.91, drift: 0.02, samples: 2100 },
]

const radarData = [
  { subject: 'Accuracy', A: 120, B: 110, fullMark: 150 },
  { subject: 'Precision', A: 98, B: 130, fullMark: 150 },
  { subject: 'Recall', A: 86, B: 130, fullMark: 150 },
  { subject: 'F1', A: 99, B: 100, fullMark: 150 },
  { subject: 'Latent', A: 85, B: 90, fullMark: 150 },
  { subject: 'Drift', A: 65, B: 85, fullMark: 150 },
]

export function SliceDashboard({ className, timeRange = "24h" }: SliceDashboardProps) {
  return (
    <div className={cn("space-y-6 animate-fade-in-up", className)}>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Slice & Fairness Analysis</h2>
          <p className="text-muted-foreground text-sm">Monitoring model performance across demographic and operational slices.</p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="outline" className="bg-emerald-500/10 text-emerald-500 border-emerald-500/20">
            Fairness: Stable
          </Badge>
          <Badge variant="outline" className="bg-amber-500/10 text-amber-500 border-amber-500/20">
            Bias Alert: Region South
          </Badge>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Performance by Slice */}
        <Card className="premium-card glass-strong">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-7">
            <div>
              <CardTitle className="text-lg font-semibold">Accuracy by Slice</CardTitle>
              <p className="text-sm text-muted-foreground mt-1">Comparison of model accuracy across key segments</p>
            </div>
            <Info className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={sliceData} layout="vertical" margin={{ left: 30, right: 30 }}>
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="rgba(255,255,255,0.1)" />
                  <XAxis type="number" domain={[0, 1]} hide />
                  <YAxis 
                    dataKey="group" 
                    type="category" 
                    axisLine={false} 
                    tickLine={false} 
                    width={100}
                    tick={{ fontSize: 12, fill: "currentColor", opacity: 0.7 }}
                  />
                  <Tooltip 
                    cursor={{ fill: 'rgba(255,255,255,0.05)' }}
                    contentStyle={{ 
                      backgroundColor: 'rgba(0,0,0,0.8)', 
                      border: '1px solid rgba(255,255,255,0.1)',
                      borderRadius: '8px',
                      fontSize: '12px'
                    }}
                  />
                  <Bar dataKey="accuracy" radius={[0, 4, 4, 0]} barSize={20}>
                    {sliceData.map((entry, index) => (
                      <Cell 
                        key={`cell-${index}`} 
                        fill={entry.accuracy < 0.8 ? "var(--color-destructive)" : "var(--gradient-start)"} 
                        fillOpacity={0.8}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Multi-dimensional Fairness Radar */}
        <Card className="premium-card glass-strong">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-7">
            <div>
              <CardTitle className="text-lg font-semibold">Fairness Profile</CardTitle>
              <p className="text-sm text-muted-foreground mt-1">Radar view of fairness metrics vs reference</p>
            </div>
            <AlertCircle className="h-4 w-4 text-amber-500" />
          </CardHeader>
          <CardContent>
            <div className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart cx="50%" cy="50%" outerRadius="80%" data={radarData}>
                  <PolarGrid stroke="rgba(255,255,255,0.1)" />
                  <PolarAngleAxis dataKey="subject" tick={{ fontSize: 11, fill: "currentColor", opacity: 0.5 }} />
                  <PolarRadiusAxis angle={30} domain={[0, 150]} tick={false} axisLine={false} />
                  <Radar
                    name="Reference"
                    dataKey="A"
                    stroke="var(--gradient-start)"
                    fill="var(--gradient-start)"
                    fillOpacity={0.4}
                  />
                  <Radar
                    name="Current"
                    dataKey="B"
                    stroke="var(--gradient-end)"
                    fill="var(--gradient-end)"
                    fillOpacity={0.2}
                  />
                  <Legend iconType="circle" />
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: 'rgba(0,0,0,0.8)', 
                      border: '1px solid rgba(255,255,255,0.1)',
                      borderRadius: '8px'
                    }}
                  />
                </RadarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}