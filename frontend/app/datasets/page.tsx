'use client'

import React from 'react'
import { Card } from '../../components/Card'
import Chart from '../../components/Chart'
import DataTable from '../../components/DataTable'
import { Shield, Database, Clock, FileText, Activity, Users, AlertTriangle } from 'lucide-react'

export default function DatasetsPage() {
  const [query, setQuery] = React.useState('')
  const [selected, setSelected] = React.useState<any>(null)
  const rows = Array.from({ length: 6 }).map((_, i) => ({
    id: i + 1,
    name: `dataset_${i + 1}`,
    privacy: i % 2 === 0 ? 'Moderate' : 'Strict',
    features: `f1, f2, f3`,
    rows: 10000 + i * 5000,
    columns: 12 + i * 3,
    lastUpdated: new Date(Date.now() - i * 86400000).toISOString().split('T')[0],
    compliance: ['SOC2', 'HIPAA', 'GDPR'][i % 3],
  }))
  const columns = [
    { key: 'name', label: 'Dataset' },
    { key: 'privacy', label: 'Privacy' },
    { key: 'features', label: 'Features' },
    { key: 'rows', label: 'Rows' },
    { key: 'compliance', label: 'Compliance' },
  ]
  const filteredRows = rows.filter((r) => r.name.toLowerCase().includes((query || '').toLowerCase()))

  const renderDrawer = (dataset: any) => (
    <div style={{ position: 'fixed', right: 0, top: 0, width: 420, height: '100%', background: '#fff', borderLeft: '1px solid #e5e7eb', padding: 20, boxShadow: '-4px 0 20px rgba(0,0,0,0.1)', overflow: 'auto', zIndex: 50 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <h3 style={{ margin: 0, fontSize: 18 }}>{dataset.name}</h3>
        <button className="btn btn-secondary" onClick={() => setSelected(null)}>Close</button>
      </div>

      {/* Stats Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 20 }}>
        <div style={{ padding: 12, background: '#f8fafc', borderRadius: 8, border: '1px solid #e2e8f0' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Database className="h-4 w-4 text-muted-foreground" />
            <span style={{ fontSize: 12, color: '#64748b' }}>Records</span>
          </div>
          <div style={{ fontSize: 20, fontWeight: 700 }}>{dataset.rows.toLocaleString()}</div>
        </div>
        <div style={{ padding: 12, background: '#f8fafc', borderRadius: 8, border: '1px solid #e2e8f0' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <FileText className="h-4 w-4 text-muted-foreground" />
            <span style={{ fontSize: 12, color: '#64748b' }}>Features</span>
          </div>
          <div style={{ fontSize: 20, fontWeight: 700 }}>{dataset.columns}</div>
        </div>
        <div style={{ padding: 12, background: '#f8fafc', borderRadius: 8, border: '1px solid #e2e8f0' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Clock className="h-4 w-4 text-muted-foreground" />
            <span style={{ fontSize: 12, color: '#64748b' }}>Last Updated</span>
          </div>
          <div style={{ fontSize: 14, fontWeight: 600 }}>{dataset.lastUpdated}</div>
        </div>
        <div style={{ padding: 12, background: '#f8fafc', borderRadius: 8, border: '1px solid #e2e8f0' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Shield className="h-4 w-4 text-muted-foreground" />
            <span style={{ fontSize: 12, color: '#64748b' }}>Privacy</span>
          </div>
          <div style={{ fontSize: 14, fontWeight: 600 }}>{dataset.privacy}</div>
        </div>
      </div>

      {/* Compliance badges */}
      <div style={{ marginBottom: 20 }}>
        <h4 style={{ fontSize: 12, color: '#64748b', marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Compliance</h4>
        <div style={{ display: 'flex', gap: 8 }}>
          {dataset.compliance && (
            <span style={{ padding: '4px 10px', background: '#10b981/10', color: '#10b981', borderRadius: 4, fontSize: 12, fontWeight: 600 }}>
              {dataset.compliance}
            </span>
          )}
        </div>
      </div>

      {/* Data Quality */}
      <div style={{ marginBottom: 20 }}>
        <h4 style={{ fontSize: 12, color: '#64748b', marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Data Quality</h4>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <span style={{ padding: '4px 10px', background: '#f0fdf4', color: '#16a34a', borderRadius: 4, fontSize: 12, fontWeight: 500 }}>99.2% Complete</span>
          <span style={{ padding: '4px 10px', background: '#fef3c7', color: '#d97706', borderRadius: 4, fontSize: 12, fontWeight: 500 }}>0.8% Missing</span>
          <span style={{ padding: '4px 10px', background: '#eff6ff', color: '#2563eb', borderRadius: 4, fontSize: 12, fontWeight: 500 }}>0.0% Duplicates</span>
        </div>
      </div>

      {/* Access Control */}
      <div style={{ marginBottom: 20 }}>
        <h4 style={{ fontSize: 12, color: '#64748b', marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Access Control</h4>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#64748b' }}>
          <Users className="h-4 w-4" />
          <span style={{ fontSize: 12 }}>3 teams have access</span>
        </div>
      </div>

      {/* Schema */}
      <div style={{ marginBottom: 20 }}>
        <h4 style={{ fontSize: 12, color: '#64748b', marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Schema</h4>
        <div style={{ background: '#f8fafc', borderRadius: 8, padding: 12, fontFamily: 'monospace', fontSize: 11 }}>
          {dataset.features.split(', ').map((f: string, i: number) => (
            <div key={i} style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0', borderBottom: i < 2 ? '1px solid #e2e8f0' : 'none' }}>
              <span>{f}</span>
              <span style={{ color: '#64748b' }}>{['float64', 'int64', 'string'][i % 3]}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Risks */}
      <div>
        <h4 style={{ fontSize: 12, color: '#64748b', marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Risks</h4>
        <div style={{ padding: 12, background: '#fef2f2', borderRadius: 8, border: '1px solid #fecaca', display: 'flex', alignItems: 'center', gap: 8 }}>
          <AlertTriangle className="h-4 w-4 text-red-500" />
          <span style={{ fontSize: 12, color: '#b91c1c' }}>No PII masking detected</span>
        </div>
      </div>

      {/* Actions */}
      <div style={{ marginTop: 20, display: 'flex', gap: 8 }}>
        <button className="btn btn-primary" style={{ flex: 1 }}>Export</button>
        <button className="btn btn-secondary" style={{ flex: 1 }}>Lineage</button>
      </div>
    </div>
  )

  return (
    <div style={{ padding: 16 }}>
      <h2>Datasets</h2>
      <p style={{ color: '#555' }}>Explore datasets and their privacy profiling summaries.</p>
      <input className="input" placeholder="Filter datasets..." value={query} onChange={(e)=>setQuery(e.target.value)} style={{ width: '100%', maxWidth: 420, marginBottom: 16 }} />
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 16 }}>
        {filteredRows.map((r) => (
          <Card key={r.id} title={r.name} onClick={() => setSelected(r)}>
            <Chart height={60} label="Dataset profiling" />
            <div style={{ marginTop: 6, fontSize: 12, color: '#64748b', display: 'flex', justifyContent: 'space-between' }}>
              <span>Privacy: {r.privacy}</span>
              <span>{r.rows.toLocaleString()} rows</span>
            </div>
          </Card>
        ))}
      </div>
      <div style={{ marginTop: 20 }}>
        <DataTable data={rows} columns={columns} onRowClick={(row) => setSelected(row)} />
      </div>
      {selected && renderDrawer(selected)}
    </div>
  )
}