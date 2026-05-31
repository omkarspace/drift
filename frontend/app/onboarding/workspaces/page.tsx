"use client";

import React from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { setCurrentWorkspace } from '@/lib/workspace'
import { setWorkspaceCookie } from '@/lib/cookie'
import { cn } from "@/lib/utils"

type Workspace = { id: string; name: string }

const WORKSPACES: Workspace[] = [
  { id: 'ws_acme', name: 'Acme Corp' },
  { id: 'ws_globex', name: 'Globex' }
]

export default function WorkspacesOnboarding() {
  const router = useRouter()

  const pick = (ws: Workspace) => {
    setCurrentWorkspace(ws.id)
    setWorkspaceCookie(ws.id)
    router.push('/dashboard')
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-zinc-950">
      <div className="max-w-2xl w-full mx-4">
        <div className="glass rounded-2xl p-8 text-center">
          <div className="w-16 h-16 rounded-2xl bg-emerald-400/20 flex items-center justify-center mx-auto mb-6">
            <span className="text-3xl font-bold text-emerald-400">D</span>
          </div>
          <h1 className="text-2xl font-bold text-white mb-2">Choose your workspace</h1>
          <p className="text-sm text-zinc-400 mb-8">Select a workspace to enable data isolation and topology for your AI Studio.</p>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-w-lg mx-auto">
            {WORKSPACES.map((ws) => (
              <button
                key={ws.id}
                onClick={() => pick(ws)}
                className="glass rounded-xl p-6 text-left transition-all glass-hover border-l-4 border-l-emerald-400"
              >
                <div className="w-10 h-10 rounded-xl bg-emerald-400/20 flex items-center justify-center mb-3">
                  <span className="text-lg font-bold text-emerald-400">{ws.name.charAt(0)}</span>
                </div>
                <h3 className="text-white font-semibold">{ws.name}</h3>
                <p className="text-xs text-zinc-500 mt-1">Click to continue</p>
              </button>
            ))}
          </div>
        </div>
        
        <div className="glass rounded-xl p-4 mt-4 text-center">
          <p className="text-sm text-zinc-500">
            Don&apos;t see your workspace?{" "}
            <Link href="/dashboard" className="text-emerald-400 hover:text-emerald-300">
              Skip for now
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}
