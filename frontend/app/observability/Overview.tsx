import React from 'react'
import HealthTile from './HealthTile'
import { useMetricHistory, METRICS } from '../../lib/prometheus'

export default function Overview({ role = 'admin' }: { role?: string }) {
  const { data: driftData, loading: driftLoading } = useMetricHistory(METRICS.mirrorDifferential, '1h', 60000)
  const { data: accuracyData, loading: accuracyLoading } = useMetricHistory(METRICS.accuracy, '1h', 60000)
  
  const latestDrift = driftData.length > 0 ? driftData[driftData.length - 1].value.toFixed(3) : 'N/A'
  const latestAccuracy = accuracyData.length > 0 ? (accuracyData[accuracyData.length - 1].value * 100).toFixed(1) + '%' : 'N/A'

  const renderMiniChart = (data: any[], color: string) => {
    if (!data || data.length === 0) {
      return <div style={{ height: 80, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#9ca3af', fontSize: 12 }}>No data</div>
    }
    const values = data.map(d => d.value)
    const min = Math.min(...values)
    const max = Math.max(...values)
    const range = max - min || 1
    const width = 100
    const height = 60
    
    const points = data.map((d, i) => {
      const x = (i / (data.length - 1)) * width
      const y = height - ((d.value - min) / range) * height
      return { x, y }
    })
    
    const pathD = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ')
    
    return (
      <svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none">
        <path d={pathD} fill="none" stroke={color} strokeWidth={2} vectorEffect="non-scaling-stroke" />
      </svg>
    )
  }

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 16, marginBottom: 12 }}>
      <HealthTile role={role} />
      <div className="card" style={{ padding: 16 }}>
        <div style={{ fontWeight: 600, marginBottom: 8 }}>Drift Score</div>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
          <span style={{ fontSize: 28, fontWeight: 700, color: Number(latestDrift) > 0.3 ? '#ef4444' : '#22c55e' }}>
            {latestDrift}
          </span>
          <span style={{ fontSize: 12, color: '#6b7280' }}>avg over 1h</span>
        </div>
        {!driftLoading && renderMinichart(driftData, '#6366f1')}
      </div>
      <div className="card" style={{ padding: 16 }}>
        <div style={{ fontWeight: 600, marginBottom: 8 }}>Accuracy</div>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
          <span style={{ fontSize: 28, fontWeight: 700, color: Number(latestAccuracy.replace('%','')) < 70 ? '#ef4444' : '#22c55e' }}>
            {latestAccuracy}
          </span>
          <span style={{ fontSize: 12, color: '#6b7280' }}>avg over 1h</span>
        </div>
        {!accuracyLoading && renderMinichart(accuracyData, '#10b981')}
      </div>
    </div>
  )
}