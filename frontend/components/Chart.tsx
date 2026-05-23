'use client'

import React from 'react'
import { useMetricHistory, MetricDataPoint } from '@/lib/prometheus'
import { AreaChart, Area, XAxis, YAxis, ResponsiveContainer, Tooltip } from 'recharts'

type ChartProps = {
  height?: number
  label?: string
  metric?: string
  color?: string
  duration?: string
}

function CustomTooltip({ active, payload, label }: any) {
  if (active && payload && payload.length) {
    return (
      <div className="bg-card/90 backdrop-blur-sm border border-border/30 rounded-lg px-3 py-2 shadow-lg">
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className="text-sm font-medium text-muted-foreground">{payload[0].value.toFixed(4)}</p>
      </div>
    )
  }
  return null
}

export default function Chart({ 
  height = 120, 
  label = 'Chart', 
  metric = 'darpan_mirror_differential',
  color = '#22d3ee',
  duration = '1h'
}: ChartProps) {
  const { data, loading, error } = useMetricHistory(metric, duration)
  
  if (loading) {
    return (
      <div 
        aria-label={label} 
        style={{ height }} 
        className="rounded-xl bg-card/30 border border-border/20 flex items-center justify-center"
      >
        <div className="flex items-center gap-2 text-muted-foreground">
          <div className="w-4 h-4 border-2 border-border border-t-cyan-500 rounded-full animate-spin" />
          <span className="text-sm">Loading...</span>
        </div>
      </div>
    )
  }

  if (error || !data || data.length === 0) {
    return (
      <div 
        aria-label={label} 
        style={{ height }} 
        className="rounded-xl bg-card/30 border border-border/20 flex items-center justify-center"
      >
        <span className="text-sm text-muted-foreground">{label} (no data)</span>
      </div>
    )
  }

  const chartData = data.map((d: MetricDataPoint) => ({
    time: d.timestamp ? new Date(d.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '',
    value: d.value
  }))

  const gradientId = `gradient-${metric.replace(/[^a-zA-Z]/g, '')}`

  return (
    <div aria-label={label} style={{ height }} className="w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={chartData} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={color} stopOpacity={0.4} />
              <stop offset="50%" stopColor={color} stopOpacity={0.15} />
              <stop offset="100%" stopColor={color} stopOpacity={0} />
            </linearGradient>
          </defs>
          <XAxis 
            dataKey="time" 
            tick={{ fontSize: 10, fill: '#6b7280' }} 
            axisLine={false}
            tickLine={false}
            interval="preserveStartEnd"
          />
          <YAxis 
            tick={{ fontSize: 10, fill: '#6b7280' }} 
            axisLine={false}
            tickLine={false}
            width={30}
            domain={['auto', 'auto']}
          />
          <Tooltip content={<CustomTooltip />} />
          <Area
            type="monotone"
            dataKey="value"
            stroke={color}
            strokeWidth={2}
            fill={`url(#${gradientId})`}
            animationDuration={1000}
            dot={false}
            activeDot={{ r: 4, fill: color, stroke: '#0a0a0f', strokeWidth: 2 }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}