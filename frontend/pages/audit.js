import { useEffect, useState } from 'react'

export default function AuditDashboard() {
  const [role, setRole] = useState('admin')
  const [logs, setLogs] = useState([])
  const [health, setHealth] = useState(null)
  const [loading, setLoading] = useState(false)

  async function fetchLogs() {
    setLoading(true)
    try {
      const resp = await fetch('/audit/logs?limit=100', {
        headers: { 'X-User-Role': role },
      })
      if (resp.ok) {
        const text = await resp.text()
        // Logs may be JSON lines; split by newline
        const lines = text.trim().split('\n').filter(l => l)
        setLogs(lines)
      } else {
        setLogs([`Error: ${resp.status} ${resp.statusText}`])
      }
    } catch (e) {
      setLogs([`Fetch error: ${e.message}`])
    } finally {
      setLoading(false)
    }
  }

  async function fetchHealth() {
    try {
      const resp = await fetch('/health', {
        headers: { 'X-User-Role': role },
      })
      if (resp.ok) {
        const data = await resp.json()
        setHealth(data)
      } else {
        setHealth({ error: resp.status + ' ' + resp.statusText })
      }
    } catch (e) {
      setHealth({ error: e.message })
    }
  }

  return (
    <div style={{ padding: 20 }}>
      <h1>Audit Dashboard (RBAC-protected)</h1>
      <div style={{ marginBottom: 20 }}>
        <label>Role: </label>
        <input value={role} onChange={e => setRole(e.target.value)} style={{ marginLeft: 8 }} />
        <button onClick={fetchLogs} style={{ marginLeft: 8 }}>Load Audit Logs</button>
        <button onClick={fetchHealth} style={{ marginLeft: 8 }}>Load Health</button>
      </div>
      <section>
        <h2>Health</h2>
        <pre style={{ background: '#f6f6f6', padding: 8 }}>{health ? JSON.stringify(health, null, 2) : 'No health data loaded'}</pre>
      </section>
      <section>
        <h2>Audit Logs</h2>
        <pre style={{ maxHeight: 400, overflow: 'auto', background: '#f6f6f6', padding: 8 }}>
{logs.length === 0 ? 'No logs loaded' : logs.join('\n')}
        </pre>
      </section>
    </div>
  )
}
