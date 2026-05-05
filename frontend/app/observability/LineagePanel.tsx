'use client'

import React, { useEffect, useState } from 'react'
import { Card } from '../../components/Card'
import { fetchJson } from '../../utils/api'
import LineageGraph from '../../components/LineageGraph'

type LineageEntry = any

export default function LineagePanel() {
  const [entries, setEntries] = useState<LineageEntry[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let mounted = true
    fetchJson('/data-lineage/list', {
      headers: { 'X-User-Role': 'admin' }
    }).then((data) => {
      if (!mounted) return
      const list = Array.isArray(data) ? data : (data?.lineage ?? data?.data ?? [])
      setEntries(list as LineageEntry[])
      setLoading(false)
    }).catch((e) => {
      if (mounted) {
        setError(e?.message ?? 'Error loading lineage')
        setLoading(false)
      }
    })
    return () => { mounted = false }
  }, [])

  if (error) {
    return (
      <Card title="Data Lineage" style={{ minHeight: 120 }}>
        <div style={{ color: '#b91c1c' }}>{`Error: ${error}`}</div>
      </Card>
    )
  }

  return (
    <Card title="Data Lineage" style={{ minHeight: 120 }}>
      {loading ? (
        <div>Loading lineage...</div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          {entries.length === 0 && <div style={{ color: '#6b7280' }}>No lineage records yet.</div>}
          {entries.map((e: any, idx: number) => (
            <div key={idx} style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <span style={{ fontFamily: 'monospace', fontSize: 12, color: '#374151' }}>{e.lineage_id ?? idx + 1}</span>
              <span style={{ fontWeight: 600 }}>{e.source_dataset}</span>
              <span>→</span>
              <span style={{ fontWeight: 600 }}>{e.target_dataset}</span>
              <span style={{ marginLeft: 'auto', color: '#6b7280' }}>{e.operation}{e.timestamp ? ` @ ${e.timestamp}` : ''}</span>
            </div>
          ))}
        </div>
      )}
      <LineageGraph entries={entries} />
    </Card>
  )
}
