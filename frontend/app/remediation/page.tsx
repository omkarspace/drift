import React from 'react'

export default function RemediationPage() {
  return (
    <div style={{ padding: 16 }}>
      <h1 style={{ fontSize: 28, marginBottom: 12 }}>Remediation Center</h1>
      <p style={{ color: '#555' }}>Policy-driven remediation workflows and retraining triggers.</p>
      <div className="card" style={{ padding: 16, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
        <section>
          <div style={{ fontWeight: 600, marginBottom: 6 }}>Remediation Rules</div>
          <div style={{ height: 120, background: '#f3f4f6', borderRadius: 6 }}>[Rules Editor Placeholder]</div>
        </section>
        <section>
          <div style={{ fontWeight: 600, marginBottom: 6 }}>Retraining Status</div>
          <div style={{ height: 120, background: '#f3f4f6', borderRadius: 6 }}>[Status Placeholder]</div>
        </section>
      </div>
    </div>
  )
}
