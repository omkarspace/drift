'use client'

import React from 'react'
import { useRouter } from 'next/navigation'
import { 
  Search, 
  Activity, 
  TrendingUp, 
  AlertTriangle, 
  Zap,
  Play,
  Database,
  Shield,
  ChevronRight,
  Cpu,
  BarChart3
} from 'lucide-react'
import { RoleGuard } from '@/components/RoleGuard'
import { fetchJson } from '@/utils/api'
import Chart from '@/components/Chart'

const metricCards = [
  { metric: 'darpan_mirror_differential', title: 'Mirror Differential', icon: Activity, color: '#22d3ee' },
  { metric: 'darpan_accuracy', title: 'Accuracy', icon: TrendingUp, color: '#a78bfa' },
  { metric: 'darpan_precision', title: 'Precision', icon: BarChart3, color: '#34d399' },
  { metric: 'darpan_recall', title: 'Recall', icon: Shield, color: '#f472b6' },
]

const quickLinks = [
  { href: '/drift', label: 'Drift Analysis', icon: AlertTriangle, desc: 'View drift detection' },
  { href: '/remediation', label: 'Remediation', icon: Zap, desc: 'Trigger auto-rollback' },
  { href: '/datasets', label: 'Datasets', icon: Database, desc: 'View data lineage' },
  { href: '/governance', label: 'Governance', icon: Shield, desc: 'Audit & compliance' },
]

export default function ObservabilityHub() {
  const [q, setQ] = React.useState('')
  const [role, setRole] = React.useState('admin')
  const [retrainStatus, setRetrainStatus] = React.useState('idle')
  const router = useRouter()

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
    <div className="w-full max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <div className="relative overflow-hidden rounded-2xl border border-border/20 bg-gradient-to-br from-card/60 to-card/30 backdrop-blur-sm p-6">
        <div className="absolute top-0 right-0 w-64 h-64 bg-muted rounded-full blur-3xl -translate-y-1/2 translate-x-1/2" />
        
        <div className="relative">
          <h1 className="text-2xl font-bold tracking-tight mb-2 flex items-center gap-2">
            <Activity className="w-6 h-6 text-muted-foreground" />
            Reflection Hub
          </h1>
          <p className="text-muted-foreground mb-4">
            Real-time model observability and drift detection
          </p>

          {/* Search */}
          <div className="relative max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <input
              type="text"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search drift, health, or profiling..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-background/50 border border-border/30 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500/50"
            />
          </div>

          {/* Role selector */}
          <div className="flex items-center gap-2 mt-4">
            <span className="text-sm text-muted-foreground">Role:</span>
            <select 
              value={role} 
              onChange={(e) => setRole(e.target.value)}
              className="px-3 py-1.5 rounded-lg bg-background/50 border border-border/30 text-sm focus:outline-none"
            >
              <option value="admin">admin</option>
              <option value="data_scientist">data_scientist</option>
              <option value="ops">ops</option>
              <option value="ml_engineer">ml_engineer</option>
            </select>
          </div>
        </div>
      </div>

      {/* Quick Links */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {quickLinks.map((link) => {
          const Icon = link.icon
          return (
            <button
              key={link.href}
              onClick={() => router.push(link.href)}
              className="group relative overflow-hidden rounded-xl border border-border/20 bg-card/40 p-4 text-left hover:bg-card/60 hover:border-border/40 transition-all"
            >
              <Icon className="w-5 h-5 text-muted-foreground mb-2" />
              <p className="font-medium text-sm">{link.label}</p>
              <p className="text-xs text-muted-foreground">{link.desc}</p>
              <ChevronRight className="absolute bottom-4 right-4 w-4 h-4 text-muted-foreground group-hover:text-foreground group-hover:translate-x-1 transition-all" />
            </button>
          )
        })}
      </div>

      {/* Metric Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {metricCards.map((card) => {
          const Icon = card.icon
          return (
            <RoleGuard 
              key={card.metric}
              allowed={['admin', 'ops', 'ml_engineer', 'data_scientist']} 
              role={role}
            >
              <div className="relative overflow-hidden rounded-2xl border border-border/20 bg-card/40 p-5">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <div 
                      className="w-10 h-10 rounded-xl flex items-center justify-center"
                      style={{ backgroundColor: `${card.color}15` }}
                    >
                      <Icon className="w-5 h-5" style={{ color: card.color }} />
                    </div>
                    <span className="font-medium">{card.title}</span>
                  </div>
                </div>
                <div style={{ height: 140 }}>
                  <Chart 
                    height={140} 
                    metric={card.metric} 
                    color={card.color}
                    duration="1h"
                  />
                </div>
              </div>
            </RoleGuard>
          )
        })}
      </div>

      {/* Remediation */}
      <RoleGuard allowed={['admin', 'ml_engineer']} role={role}>
        <div className="relative overflow-hidden rounded-2xl border border-border/20 bg-card/40 p-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-primary/15 flex items-center justify-center">
                <Zap className="w-5 h-5 text-foreground" />
              </div>
              <div>
                <h3 className="font-medium">Remediation Center</h3>
                <p className="text-sm text-muted-foreground">Trigger model retraining or rollback</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-sm text-muted-foreground">{retrainStatus}</span>
              <button 
                onClick={startRetrain}
                disabled={retrainStatus === 'starting'}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-primary to-primary text-primary-foreground font-medium text-sm hover:opacity-90 transition-opacity disabled:opacity-50"
              >
                <Play className="w-4 h-4" />
                Start Retraining
              </button>
            </div>
          </div>
        </div>
      </RoleGuard>
    </div>
  )
}