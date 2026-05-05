'use client'

import React from 'react'
import SearchBar from './SearchBar'
import { Card } from '../../components/Card'
import Chart from '../../components/Chart'
import HealthTile from './HealthTile'
import Overview from './Overview'
import LineagePanel from './LineagePanel'
import { RoleGuard } from '../../components/RoleGuard'
import { fetchJson } from '../../utils/api'

export default function ObservabilityHub() {
  const [q, setQ] = React.useState('')
  const [role, setRole] = React.useState('admin')
  const [retrainStatus, setRetrainStatus] = React.useState('idle')

  const startRetrain = async () => {
    setRetrainStatus('starting')
    try {
      const payload = { model_id: 'sample-model', trigger: 'manual', reason: 'UI patch' }
      const res = await fetchJson('/remediate/retrain', {
        method: 'POST',
        headers: { 'X-User-Role': role, 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      })
      const pipelineId = (res && (res as any).pipeline_id) || ''
      setRetrainStatus(`started${pipelineId ? `: ${pipelineId}` : ''}`)
    } catch (e: any) {
      setRetrainStatus('failed')
    }
  }
  return (
    <div style={{ padding: 16 }}>
      <h1 style={{ fontSize: 28, marginBottom: 12 }}>Observability Hub</h1>
      <SearchBar value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search drift, health, or profiling..." />
      <div style={{ marginTop: 8 }}>
        <span style={{ marginRight: 8 }}>Role:</span>
        <select value={role} onChange={(e) => setRole(e.target.value)}>
          <option value="admin">admin</option>
          <option value="data_scientist">data_scientist</option>
          <option value="ops">ops</option>
          <option value="ml_engineer">ml_engineer</option>
        </select>
      </div>
      <div style={{ gridColumn: '1 / -1', marginTop: 12 }}>
        <HealthTile role={role} />
      </div>
      <Overview role={role} />
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 16 }}>
        <RoleGuard allowed={['admin', 'ops', 'ml_engineer', 'data_scientist']} role={role}>
          <Card title="Drift Score">
            <Chart height={120} label="Drift Chart" metric="darpan_mirror_differential" />
          </Card>
        </RoleGuard>
        <RoleGuard allowed={['admin', 'ops', 'ml_engineer', 'data_scientist']} role={role}>
          <Card title="Health Snapshot">
            <Chart height={120} label="Health Snapshot" metric="darpan_accuracy" />
          </Card>
        </RoleGuard>
        <RoleGuard allowed={['admin', 'data_scientist', 'ml_engineer']} role={role}>
          <Card title="Data Profiling Overview">
            <Chart height={120} label="Profiling" metric="darpan_missing_ratio" />
          </Card>
        </RoleGuard>
        <RoleGuard allowed={['admin', 'data_scientist', 'ops', 'ml_engineer']} role={role}>
          <LineagePanel />
        </RoleGuard>
        <RoleGuard allowed={['admin', 'ml_engineer']} role={role}>
          <Card title="Remediation Center" style={{ minHeight: 120 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <button className="btn btn-primary" onClick={startRetrain}>Start Retraining</button>
              <span style={{ fontSize: 12, color: '#6b7280' }}>{retrainStatus}</span>
            </div>
          </Card>
        </RoleGuard>
      </div>
    </div>
  )
}
