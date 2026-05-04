import React from 'react'
import { fetchJson } from '../../utils/api'

type Health = {
  status: string
  database_connected?: boolean
  cache_connected?: boolean
  model_loaded?: boolean
  timestamp?: string
  version?: string
  uptime?: number
}

export const HealthTile: React.FC<{ role?: string }> = ({ role = 'admin' }) => {
  const [health, setHealth] = React.useState<Health | null>(null)
  const [error, setError] = React.useState<string | null>(null)
  const [loading, setLoading] = React.useState(true)

  React.useEffect(() => {
    let mounted = true
    setLoading(true)
    fetchJson('/health', {
      headers: {
        'X-User-Role': role
      }
    })
      .then((data) => {
        if (mounted) {
          setHealth(data as Health)
          setError(null)
        }
      })
      .catch((e) => {
        if (mounted) setError(e.message)
      })
      .finally(() => {
        if (mounted) setLoading(false)
      })
    return () => { mounted = false }
  }, [role])

  if (loading) {
    return (
      <div className="card" style={{ padding: 16 }}>
        <div style={{ fontWeight: 600, marginBottom: 6 }}>Platform Health</div>
        <div style={{ color: '#6b7280' }}>Loading...</div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="card" style={{ padding: 16, borderColor: '#fecaca' }}>
        <div style={{ fontWeight: 600, marginBottom: 6 }}>Platform Health</div>
        <div style={{ color: '#b91c1c', fontSize: 13 }}>Error: {error}</div>
        <div style={{ fontSize: 12, color: '#6b7280', marginTop: 4 }}>Retrying...</div>
      </div>
    )
  }

  const ok = health?.model_loaded && health?.database_connected
  const uptimeMinutes = health?.uptime ? Math.floor(health.uptime / 60) : 0
  
  return (
    <div className="card" style={{ padding: 16, borderColor: ok ? '#86efac' : '#fecaca' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
        <div style={{ fontWeight: 600 }}>Platform Health</div>
        <div style={{ 
          padding: '4px 10px', 
          borderRadius: 12, 
          fontSize: 11, 
          fontWeight: 600,
          background: ok ? '#dcfce7' : '#fee2e2',
          color: ok ? '#16a34a' : '#dc2626'
        }}>
          {ok ? '● Healthy' : '○ Issues'}
        </div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, fontSize: 13 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <div style={{ width: 8, height: 8, borderRadius: '50%', background: health?.model_loaded ? '#22c55e' : '#ef4444' }} />
          <span>Model: {health?.model_loaded ? 'Loaded' : 'Not loaded'}</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <div style={{ width: 8, height: 8, borderRadius: '50%', background: health?.database_connected ? '#22c55e' : '#ef4444' }} />
          <span>DB: {health?.database_connected ? 'Connected' : 'Disconnected'}</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <div style={{ width: 8, height: 8, borderRadius: '50%', background: health?.cache_connected ? '#22c55e' : '#f59e0b' }} />
          <span>Cache: {health?.cache_connected ? 'Connected' : 'N/A'}</span>
        </div>
        <div>
          <span style={{ color: '#6b7280' }}>Uptime: </span>
          <span style={{ fontWeight: 500 }}>{uptimeMinutes > 0 ? `${uptimeMinutes}m` : 'N/A'}</span>
        </div>
      </div>
      {health?.version && (
        <div style={{ fontSize: 11, color: '#6b7280', marginTop: 8, paddingTop: 8, borderTop: '1px solid #e5e7eb' }}>
          Version: {health.version} • Last updated: {health?.timestamp ? new Date(health.timestamp).toLocaleTimeString() : 'N/A'}
        </div>
      )}
    </div>
  )
}

export default HealthTile