import React from 'react'
import Link from 'next/link'
import { UserButton, SignInButton } from '@clerk/nextjs'

export default function HomePage() {
  return (
    <div style={{ padding: 24 }}>
      <h1 style={{ fontSize: 28, marginBottom: 12 }}>Darpan - ML Observability</h1>
      <p style={{ color: '#555', maxWidth: 800, marginBottom: 24 }}>
        High-fidelity observability for production ML models. Detect drift, monitor quality, and ensure model reliability.
      </p>
      
      {/* Quick Links */}
      <div style={{ display: 'flex', gap: 12, marginBottom: 24 }}>
        <Link href="/observability" style={{ padding: '12px 24px', background: '#2563eb', color: 'white', borderRadius: 6, textDecoration: 'none' }}>
          Launch Dashboard
        </Link>
        <Link href="/datasets" style={{ padding: '12px 24px', border: '1px solid #e5e7eb', borderRadius: 6, textDecoration: 'none' }}>
          Datasets
        </Link>
      </div>
      
      {/* Features */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 16 }}>
        <section style={{ border: '1px solid #e5e7eb', borderRadius: 8, padding: 16 }}>
          <div style={{ fontWeight: 600, marginBottom: 8 }}>🪞 Mirror Differential</div>
          <p style={{ color: '#6b7280', fontSize: 14 }}>Detect model drift with high-fidelity metrics</p>
        </section>
        <section style={{ border: '1px solid #e5e7eb', borderRadius: 8, padding: 16 }}>
          <div style={{ fontWeight: 600, marginBottom: 8 }}>📊 Health Monitoring</div>
          <p style={{ color: '#6b7280', fontSize: 14 }}>Real-time model health snapshots</p>
        </section>
        <section style={{ border: '1px solid #e5e7eb', borderRadius: 8, padding: 16 }}>
          <div style={{ fontWeight: 600, marginBottom: 8 }}>🔒 Data Privacy</div>
          <p style={{ color: '#6b7280', fontSize: 14 }}>PII detection and privacy profiling</p>
        </section>
        <section style={{ border: '1px solid #e5e7eb', borderRadius: 8, padding: 16 }}>
          <div style={{ fontWeight: 600, marginBottom: 8 }}>🔄 Data Lineage</div>
          <p style={{ color: '#6b7280', fontSize: 14 }}>Track data transformations across pipelines</p>
        </section>
      </div>
    </div>
  )
}