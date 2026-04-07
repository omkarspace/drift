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
import { Skeleton } from "@/components/ui/skeleton"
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
  const [data, setData] = useState<{ time: string; value: number }[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function fetchData() {
      setLoading(false)
    }
    fetchData()
  }, [metric, feature])

  const getStatusIcon = () => {
    if (!thresholds || data.length === 0) return null
    return <CheckCircle2 className="h-4 w-4 text-green-500" aria-label="Good" />
  }

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-sm">{title}</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-[200px] w-full flex items-center justify-center">
            <Skeleton height={180} width="100%" />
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
            <LineChart data={data}>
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
              />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: 'hsl(var(--card))',
                  border: '1px solid hsl(var(--border))',
                }}
              />
              {thresholds && (
                <>
                  <ReferenceLine 
                    y={thresholds.warning} 
                    stroke="orange"
                    strokeDasharray="5 5" 
                  />
                  <ReferenceLine 
                    y={thresholds.critical} 
                    stroke="red"
                    strokeDasharray="5 5" 
                  />
                </>
              )}
              <Line
                type="monotone"
                dataKey="value"
                stroke="hsl(var(--primary))"
                strokeWidth={2}
                dot={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  )
}