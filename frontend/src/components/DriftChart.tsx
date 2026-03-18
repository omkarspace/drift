"use client"

import { useEffect, useState, useMemo } from "react"
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
} from "recharts"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { queryRangePrometheus, METRICS } from "@/lib/prometheus"
import { downsampleLTTB, DataPoint } from "@/lib/data-sampling"
import { CheckCircle2, AlertTriangle, XCircle } from "lucide-react"

interface DriftChartProps {
  title: string
  metric: string
  feature?: string
  thresholds?: {
    warning: number
    critical: number
  }
}

export function DriftChart({ title, metric, feature, thresholds }: DriftChartProps) {
  const [data, setData] = useState<{ time: string; value: number; timestamp: number }[]>([])
  const [loading, setLoading] = useState(true)
  
  // Maximum points to render - prevents UI freeze with large datasets
  const MAX_RENDER_POINTS = 200

  useEffect(() => {
    async function fetchData() {
      const now = Math.floor(Date.now() / 1000)
      const sixHoursAgo = now - 6 * 60 * 60
      
      let query = metric
      if (feature) {
        query = `${metric}{feature="${feature}"}`
      }

      const rawData = await queryRangePrometheus(query, sixHoursAgo, now, "5m")
      
      const formattedData = rawData.map((item) => ({
        time: new Date(item.time * 1000).toLocaleTimeString([], { 
          hour: '2-digit', 
          minute: '2-digit' 
        }),
        value: item.value,
        timestamp: item.time, // Keep raw timestamp for downsampling
      }))

      setData(formattedData)
      setLoading(false)
    }

    fetchData()
    const interval = setInterval(fetchData, 30000)
    return () => clearInterval(interval)
  }, [metric, feature])
  
  // Downsample data for large datasets to prevent UI freeze
  const downsampledData = useMemo(() => {
    if (data.length <= MAX_RENDER_POINTS) {
      return data
    }
    
    // Convert to DataPoint format for LTTB algorithm
    const dataPoints: DataPoint[] = data.map(d => ({
      time: d.timestamp || 0,
      value: d.value,
      timeStr: d.time,
    }))
    
    // Downsample using LTTB
    const downsampled = downsampleLTTB(dataPoints, MAX_RENDER_POINTS, 'time', 'value')
    
    // Convert back to chart format
    return downsampled.map(d => ({
      time: d.timeStr || new Date(d.time * 1000).toLocaleTimeString(),
      value: d.value,
    }))
  }, [data])

  const getLineColor = () => {
    if (!thresholds || data.length === 0) return "#8884d8"
    
    const latestValue = data[data.length - 1]?.value
    if (latestValue === undefined) return "#8884d8"
    
    if (latestValue >= thresholds.critical) return "#22c55e" // green
    if (latestValue >= thresholds.warning) return "#f59e0b" // orange
    return "#ef4444" // red
  }

  // Get status icon for accessibility
  const getStatusIcon = () => {
    if (!thresholds || data.length === 0) return null
    const latestValue = data[data.length - 1]?.value
    if (latestValue === undefined) return null

    if (latestValue >= thresholds.critical) return <CheckCircle2 className="h-4 w-4 text-green-500" aria-label="Good" />
    if (latestValue >= thresholds.warning) return <AlertTriangle className="h-4 w-4 text-yellow-500" aria-label="Warning" />
    return <XCircle className="h-4 w-4 text-red-500" aria-label="Critical" />
  }

  // Get accessible status text
  const getStatusText = () => {
    if (!thresholds || data.length === 0) return "No data"
    const latestValue = data[data.length - 1]?.value
    if (latestValue === undefined) return "No data"

    if (latestValue >= thresholds.critical) return "Status: Good"
    if (latestValue >= thresholds.warning) return "Status: Warning"
    return "Status: Critical"
  }

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-sm">{title}</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-[200px] flex items-center justify-center text-muted-foreground">
            Loading...
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm flex items-center gap-2">
          {title}
          {getStatusIcon()}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="h-[200px]">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={downsampledData}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
              <XAxis 
                dataKey="time" 
                tick={{ fontSize: 10 }} 
                className="fill-muted-foreground"
              />
              <YAxis 
                domain={[0, 1]} 
                tick={{ fontSize: 10 }}
                className="fill-muted-foreground"
                aria-label="Value (0-1)"
              />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: 'hsl(var(--card))',
                  border: '1px solid hsl(var(--border))',
                  borderRadius: 'var(--radius)',
                }}
                labelStyle={{ color: 'hsl(var(--foreground))' }}
              />
              {thresholds && (
                <>
                  <ReferenceLine 
                    y={thresholds.warning} 
                    stroke="#f59e0b" 
                    strokeDasharray="5 5" 
                  />
                  <ReferenceLine 
                    y={thresholds.critical} 
                    stroke="#ef4444" 
                    strokeDasharray="5 5" 
                  />
                </>
              )}
              <Line
                type="monotone"
                dataKey="value"
                stroke={getLineColor()}
                strokeWidth={2}
                dot={false}
                aria-label={getStatusText()}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  )
}
