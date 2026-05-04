import React from 'react'

export default function DriftPage() {
  return (
    <div style={{ padding: 16 }}>
      <h2>Drift by Surface</h2>
      <p style={{ color: '#555' }}>Visualize drift across features, datasets, and models.</p>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
        <div className="card" style={{ padding: 16 }}>
          <div style={{ fontWeight: 600, marginBottom: 6 }}>Feature Drift</div>
          <div style={{ height: 120, background: '#f3f4f6', borderRadius: 6 }}>[Chart]</div>
        </div>
        <div className="card" style={{ padding: 16 }}>
          <div style={{ fontWeight: 600, marginBottom: 6 }}>Model Drift</div>
          <div style={{ height: 120, background: '#f3f4f6', borderRadius: 6 }}>[Chart]</div>
        </div>
      </div>
    </div>
  )
}
