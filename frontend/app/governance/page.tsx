'use client'

import React from 'react'
import DataTable from '../../components/DataTable'

type RoleRow = { id: number; name: string; permissions: string }

export default function GovernancePage() {
  const [currentRole, setCurrentRole] = React.useState<string>('admin')
  const [roles, setRoles] = React.useState<RoleRow[]>([
    { id: 1, name: 'admin', permissions: 'all' },
  ])
  const [newRole, setNewRole] = React.useState<string>('')
  const [newPerms, setNewPerms] = React.useState<string>('read, write, audit')

  const addRole = () => {
    if (!newRole?.trim()) return
    const next = { id: roles.length + 1, name: newRole.trim(), permissions: newPerms }
    setRoles((r) => [...r, next])
    setNewRole('')
  }
  return (
    <div style={{ padding: 16 }}>
      <h1 style={{ fontSize: 28, marginBottom: 12 }}>Governance & RBAC</h1>
      <p style={{ color: '#555' }}>RBAC administration, audit policies, and access controls.</p>
      <div className="card" style={{ padding: 16, marginTop: 8 }}>
        <div style={{ fontWeight: 600, marginBottom: 6 }}>RBAC Administration</div>
        <div style={{ marginTop: 8 }}>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <span>Current role in UI:</span>
            <select value={currentRole} onChange={(e) => setCurrentRole(e.target.value)}>
              <option value="admin">admin</option>
              <option value="ops">ops</option>
              <option value="ml_engineer">ml_engineer</option>
              <option value="data_scientist">data_scientist</option>
            </select>
          </div>
          {currentRole === 'admin' ? (
            <div style={{ marginTop: 12 }}>
              <div style={{ fontWeight: 600, marginBottom: 6 }}>Create Role</div>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <input className="input" placeholder="Role name" value={newRole} onChange={(e)=>setNewRole(e.target.value)} />
                <input className="input" placeholder="Permissions (comma-separated)" value={newPerms} onChange={(e)=>setNewPerms(e.target.value)} />
                <button className="btn btn-primary" onClick={addRole}>Add Role</button>
              </div>
              <div style={{ marginTop: 12 }}>
                <DataTable
                  data={roles as any}
                  columns={[{ key: 'id', label: 'ID' }, { key: 'name', label: 'Role' }, { key: 'permissions', label: 'Permissions' }]}
                />
              </div>
            </div>
          ) : (
            <div style={{ marginTop: 8, color: '#6b7280' }}>
              Admin access required to manage roles.
            </div>
          )}
        </div>
      </div>
      <div className="card" style={{ padding: 16, marginTop: 8 }}>
        <div style={{ fontWeight: 600, marginBottom: 6 }}>Audit Policy & Reports</div>
        <div style={{ height: 150, background: '#f3f4f6', borderRadius: 6 }}>[Audit UI Placeholder]</div>
      </div>
    </div>
  )
}
