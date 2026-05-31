import React, { useEffect, useState } from 'react'
import { fetchJson } from '../../utils/api'

const ProfilePanel: React.FC = () => {
  const [profile, setProfile] = useState<any>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let mounted = true
    fetchJson('/data-profile/sample_dataset', {
      headers: { 'X-User-Role': 'admin' }
    })
      .then((data) => {
        if (mounted) setProfile(data)
      })
      .catch((e) => {
        if (mounted) setError(e?.message ?? 'error')
      })
    return () => { mounted = false }
  }, [])

  if (error) return <div className="card" style={{ padding: 16 }}>Error loading profile: {error}</div>
  if (!profile) return <div className="card" style={{ padding: 16 }}>Loading dataset profile...</div>

  return (
    <div className="card" style={{ padding: 16 }}>
      <div style={{ fontWeight: 600, marginBottom: 6 }}>Dataset Profile: sample_dataset</div>
      <pre style={{ whiteSpace: 'pre-wrap', fontFamily: 'monospace', fontSize: 12 }}>{JSON.stringify(profile, null, 2)}</pre>
    </div>
  )
}

export default ProfilePanel
