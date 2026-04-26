"use client";

import React, { useEffect, useState } from 'react'
import { setCurrentWorkspace, getCurrentWorkspace } from '@/lib/workspace'
import { setWorkspaceCookie } from '@/lib/cookie'

type Workspace = { id: string; name: string }

const AVAILABLE_WORKSPACES: Workspace[] = [
  { id: 'ws_acme', name: 'Acme Corp' },
  { id: 'ws_globex', name: 'Globex' }
]

export const WorkspaceSwitcher: React.FC = () => {
  const [selected, setSelected] = useState<string>(getCurrentWorkspace() ?? AVAILABLE_WORKSPACES[0].id)

  useEffect(() => {
    // initialize workspace_id if none
    const current = getCurrentWorkspace()
    if (!current && AVAILABLE_WORKSPACES.length > 0) {
      const first = AVAILABLE_WORKSPACES[0].id
      setCurrentWorkspace(first)
      setSelected(first)
      setWorkspaceCookie(first)
    } else if (current) {
      setSelected(current)
    }
  }, [])

  const onChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const value = e.target.value
    setSelected(value)
    setCurrentWorkspace(value)
    setWorkspaceCookie(value)
  }

  return (
    <div className="workspace-switcher flex items-center gap-2">
      <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Workspace</span>
      <select value={selected} onChange={onChange} className="bg-card border border-border rounded-md px-3 py-2 text-sm">
        {AVAILABLE_WORKSPACES.map((ws) => (
          <option key={ws.id} value={ws.id}>{ws.name}</option>
        ))}
      </select>
    </div>
  )
}
