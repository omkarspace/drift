import React from 'react'
import { useMetricHistory, MetricDataPoint } from '@/lib/prometheus'

type ChartProps = {
  height?: number
  label?: string
  metric?: string
  color?: string
  duration?: string
}

export default function Chart({ 
  height = 120, 
  label = 'Chart', 
  metric = 'darpan_mirror_differential',
  color = '#6366f1',
  duration = '1h'
}: ChartProps) {
  const { data, loading, error } = useMetricHistory(metric, duration)
  
  if (loading) {
    return (
      <div aria-label={label} style={{ height, background: '#f9fafb', borderRadius: 6, border: '1px solid #e5e7eb', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <span style={{ fontSize: 12, color: '#6b7280' }}>Loading...</span>
      </div>
    )
  }

  if (error || !data || data.length === 0) {
    return (
      <div aria-label={label} style={{ height, background: '#f9fafb', borderRadius: 6, border: '1px solid #e5e7eb', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <span style={{ fontSize: 12, color: '#6b7280' }}>{label} (no data)</span>
      </div>
    )
  }

  const values = data.map(d => d.value)
  const min = Math.min(...values)
  const max = Math.max(...values)
  const range = max - min || 1
  const width = 100
  const chartHeight = height - 20
  
  const points = data.map((d, i) => {
    const x = (i / (data.length - 1)) * width
    const y = chartHeight - ((d.value - min) / range) * chartHeight
    return { x, y }
  })

  const pathD = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ')
  const areaD = `${pathD} L ${width} ${chartHeight} L 0 ${chartHeight} Z`

  return (
    <div aria-label={label} style={{ height, padding: 10 }}>
      <svg width="100%" height={chartHeight} viewBox={`0 0 ${width} ${chartHeight}`} preserveAspectRatio="none">
        <defs>
          <linearGradient id={`gradient-${metric}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity={0.3} />
            <stop offset="100%" stopColor={color} stopOpacity={0.05} />
          </linearGradient>
        </defs>
        <path d={areaD} fill={`url(#gradient-${metric})`} />
        <path d={pathD} fill="none" stroke={color} strokeWidth={2} vectorEffect="non-scaling-stroke" />
        {points.length > 0 && (
          <circle 
            cx={points[points.length - 1].x} 
            cy={points[points.length - 1].y} 
            r={3} 
            fill={color} 
          />
        )}
      </svg>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10, color: '#6b7280', marginTop: 4 }}>
        <span>{data[0]?.timestamp ? new Date(data[0].timestamp).toLocaleTimeString() : ''}</span>
        <span>{data[data.length - 1]?.timestamp ? new Date(data[data.length - 1].timestamp).toLocaleTimeString() : ''}</span>
      </div>
    </div>
  )
}