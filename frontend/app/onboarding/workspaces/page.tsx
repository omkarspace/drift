"use client";

import React from 'react'
import { isEnabled } from '@/lib/feature_flags'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { setCurrentWorkspace } from '@/lib/workspace'
import { setWorkspaceCookie } from '@/lib/cookie'

type Workspace = { id: string; name: string }

const WORKSPACES: Workspace[] = [
  { id: 'ws_acme', name: 'Acme Corp' },
  { id: 'ws_globex', name: 'Globex' }
]

export default function WorkspacesOnboarding() {
  const router = useRouter()
  const canEnable = isEnabled('TENANCY_ONBOARDING')
  if (!canEnable) {
    router.push('/dashboard')
    return null
  }

  const pick = (ws: Workspace) => {
    setCurrentWorkspace(ws.id)
    setWorkspaceCookie(ws.id)
    router.push('/dashboard')
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <div className="max-w-2xl w-full p-6 bg-card/60 rounded-xl shadow-lg border border-border/20">
        <h1 className="text-2xl font-bold mb-4">Choose your workspace</h1>
        <p className="text-sm text-muted-foreground mb-6">Select a workspace to enable data isolation and topology for your AI Studio.</p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {WORKSPACES.map((ws) => (
            <button key={ws.id} onClick={() => pick(ws)} className="flex flex-col items-start justify-center p-4 rounded-lg border border-border/20 bg-background hover:bg-card/80">
              <span className="font-semibold">{ws.name}</span>
              <span className="text-xs text-muted-foreground">Workspace ID: {ws.id}</span>
            </button>
          ))}
        </div>
        <div className="mt-6 text-right">
          <Link href="/dashboard" className="text-sm text-muted-foreground hover:underline">Skip to Dashboard</Link>
        </div>
      </div>
    </div>
  )
}
