"use client"

import { useState } from "react"
import { Zap, RefreshCw, CheckCircle2, AlertTriangle, Clock, Play } from "lucide-react"
import { cn } from "@/lib/utils"

export default function RemediationPage() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Remediation Center</h1>
          <p className="text-sm text-zinc-400 mt-1">Policy-driven remediation workflows and retraining triggers</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="glass rounded-xl p-6">
          <div className="flex items-center gap-2 mb-4">
            <Zap className="h-5 w-5 text-emerald-400" />
            <h3 className="text-lg font-semibold text-white">Remediation Rules</h3>
          </div>
          <p className="text-sm text-zinc-500 mb-4">Configure automated responses to drift and health events.</p>
          <div className="glass rounded-lg p-8 text-center">
            <Zap className="h-8 w-8 mx-auto mb-3 text-zinc-600" />
            <p className="text-sm text-zinc-500">Remediation rules will appear here</p>
            <button className="mt-4 px-4 py-2 bg-emerald-400 text-zinc-950 rounded-xl font-medium hover:bg-emerald-300 transition-colors">
              Create Rule
            </button>
          </div>
        </div>

        <div className="glass rounded-xl p-6">
          <div className="flex items-center gap-2 mb-4">
            <RefreshCw className="h-5 w-5 text-emerald-400" />
            <h3 className="text-lg font-semibold text-white">Retraining Status</h3>
          </div>
          <p className="text-sm text-zinc-500 mb-4">Monitor active and scheduled retraining jobs.</p>
          <div className="glass rounded-lg p-8 text-center">
            <RefreshCw className="h-8 w-8 mx-auto mb-3 text-zinc-600" />
            <p className="text-sm text-zinc-500">No retraining jobs active</p>
            <button className="mt-4 px-4 py-2 glass rounded-xl text-sm text-zinc-400 hover:text-white transition-colors">
              View History
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
