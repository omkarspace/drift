'use client'

import React from 'react'
import Chart from '@/components/Chart'
import { Shield, Database, Clock, FileText, Activity, Users, AlertTriangle, X, Search } from 'lucide-react'
import { cn } from '@/lib/utils'

export default function DatasetsPage() {
  const [query, setQuery] = React.useState('')
  const [selected, setSelected] = React.useState<any>(null)
  const rows = Array.from({ length: 6 }).map((_, i) => ({
    id: i + 1,
    name: `dataset_${i + 1}`,
    privacy: i % 2 === 0 ? 'Moderate' : 'Strict',
    features: `f1, f2, f3`,
    rows: 10000 + i * 5000,
    columns: 12 + i * 3,
    lastUpdated: new Date(Date.now() - i * 86400000).toISOString().split('T')[0],
    compliance: ['SOC2', 'HIPAA', 'GDPR'][i % 3],
  }))
  const filteredRows = rows.filter((r) => r.name.toLowerCase().includes((query || '').toLowerCase()))

  const privacyColor = (p: string) =>
    p === 'Strict' ? 'bg-red-500/20 text-red-400 border-red-500/30' : 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30'

  const complianceColor = (c: string) =>
    c === 'HIPAA' ? 'bg-violet-500/20 text-violet-400 border-violet-500/30'
    : c === 'GDPR' ? 'bg-blue-500/20 text-blue-400 border-blue-500/30'
    : 'bg-amber-500/20 text-amber-400 border-amber-500/30'

  const renderDrawer = (dataset: any) => (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex justify-end">
      <div className="glass rounded-2xl p-6 w-full max-w-lg h-full overflow-y-auto m-4">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-xl font-bold text-white">{dataset.name}</h3>
          <button onClick={() => setSelected(null)}
            className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/5 border border-white/10 text-zinc-400 hover:text-white hover:bg-white/10 transition-all">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3 mb-6">
          <div className="bg-white/5 border border-white/10 rounded-xl p-4">
            <div className="flex items-center gap-2 mb-1">
              <Database className="h-4 w-4 text-zinc-400" />
              <span className="text-[10px] font-bold uppercase tracking-widest text-zinc-500">Records</span>
            </div>
            <div className="text-xl font-black text-white">{dataset.rows.toLocaleString()}</div>
          </div>
          <div className="bg-white/5 border border-white/10 rounded-xl p-4">
            <div className="flex items-center gap-2 mb-1">
              <FileText className="h-4 w-4 text-zinc-400" />
              <span className="text-[10px] font-bold uppercase tracking-widest text-zinc-500">Features</span>
            </div>
            <div className="text-xl font-black text-white">{dataset.columns}</div>
          </div>
          <div className="bg-white/5 border border-white/10 rounded-xl p-4">
            <div className="flex items-center gap-2 mb-1">
              <Clock className="h-4 w-4 text-zinc-400" />
              <span className="text-[10px] font-bold uppercase tracking-widest text-zinc-500">Last Updated</span>
            </div>
            <div className="text-sm font-bold text-white">{dataset.lastUpdated}</div>
          </div>
          <div className="bg-white/5 border border-white/10 rounded-xl p-4">
            <div className="flex items-center gap-2 mb-1">
              <Shield className="h-4 w-4 text-zinc-400" />
              <span className="text-[10px] font-bold uppercase tracking-widest text-zinc-500">Privacy</span>
            </div>
            <div className="text-sm font-bold text-white">{dataset.privacy}</div>
          </div>
        </div>

        <div className="mb-6">
          <h4 className="text-[10px] font-black uppercase tracking-widest text-zinc-500 mb-3">Compliance</h4>
          <div className="flex gap-2">
            {dataset.compliance && (
              <span className={cn("px-3 py-1 rounded-full text-xs font-medium border", complianceColor(dataset.compliance))}>
                {dataset.compliance}
              </span>
            )}
          </div>
        </div>

        <div className="mb-6">
          <h4 className="text-[10px] font-black uppercase tracking-widest text-zinc-500 mb-3">Data Quality</h4>
          <div className="flex gap-2 flex-wrap">
            <span className="px-3 py-1 rounded-full text-xs font-medium border bg-emerald-500/20 text-emerald-400 border-emerald-500/30">99.2% Complete</span>
            <span className="px-3 py-1 rounded-full text-xs font-medium border bg-amber-500/20 text-amber-400 border-amber-500/30">0.8% Missing</span>
            <span className="px-3 py-1 rounded-full text-xs font-medium border bg-blue-500/20 text-blue-400 border-blue-500/30">0.0% Duplicates</span>
          </div>
        </div>

        <div className="mb-6">
          <h4 className="text-[10px] font-black uppercase tracking-widest text-zinc-500 mb-3">Access Control</h4>
          <div className="flex items-center gap-2 text-zinc-400">
            <Users className="h-4 w-4" />
            <span className="text-sm font-medium">3 teams have access</span>
          </div>
        </div>

        <div className="mb-6">
          <h4 className="text-[10px] font-black uppercase tracking-widest text-zinc-500 mb-3">Schema</h4>
          <div className="bg-white/5 border border-white/10 rounded-xl p-4 font-mono text-xs space-y-2">
            {dataset.features.split(', ').map((f: string, i: number) => (
              <div key={i} className="flex justify-between text-zinc-300">
                <span>{f}</span>
                <span className="text-zinc-500">{['float64', 'int64', 'string'][i % 3]}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="mb-6">
          <h4 className="text-[10px] font-black uppercase tracking-widest text-zinc-500 mb-3">Risks</h4>
          <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-4 flex items-center gap-3">
            <AlertTriangle className="h-4 w-4 text-red-400 shrink-0" />
            <span className="text-sm font-medium text-red-400">No PII masking detected</span>
          </div>
        </div>

        <div className="flex gap-3 mt-6">
          <button className="flex-1 px-4 py-2.5 rounded-xl bg-emerald-500/20 border border-emerald-500/30 text-emerald-400 text-sm font-bold hover:bg-emerald-500/30 transition-all">Export</button>
          <button className="flex-1 px-4 py-2.5 rounded-xl bg-white/5 border border-white/10 text-zinc-300 text-sm font-bold hover:bg-white/10 transition-all">Lineage</button>
        </div>
      </div>
    </div>
  )

  return (
    <div className="space-y-6">
      <div className="glass rounded-2xl p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-black tracking-tight text-white">Datasets</h1>
            <p className="text-sm text-zinc-400 mt-1">Explore datasets and their privacy profiling summaries.</p>
          </div>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500" />
            <input
              className="bg-white/5 border border-white/10 rounded-xl pl-10 pr-4 py-2.5 text-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/30 w-full sm:w-72"
              placeholder="Filter datasets..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredRows.map((r) => (
          <button key={r.id} onClick={() => setSelected(r)}
            className="glass rounded-2xl p-5 text-left w-full glass-hover cursor-pointer">
            <div className="flex items-start justify-between mb-3">
              <h3 className="text-lg font-bold text-white">{r.name}</h3>
              <span className={cn("px-2 py-0.5 rounded-full text-xs font-medium border", privacyColor(r.privacy))}>
                {r.privacy}
              </span>
            </div>
            <Chart height={60} label="Dataset profiling" />
            <div className="flex items-center justify-between mt-3 text-xs text-zinc-500">
              <span className="font-medium">{r.rows.toLocaleString()} rows</span>
              <span className={cn("px-2 py-0.5 rounded-full text-xs font-medium border", complianceColor(r.compliance))}>
                {r.compliance}
              </span>
            </div>
          </button>
        ))}
      </div>

      {filteredRows.length === 0 && (
        <div className="glass rounded-2xl p-12 text-center">
          <Search className="h-10 w-10 mx-auto mb-3 text-zinc-500" />
          <p className="text-zinc-400 font-medium">No datasets matching &ldquo;{query}&rdquo;</p>
        </div>
      )}

      <div className="glass rounded-2xl p-6">
        <h3 className="text-lg font-bold text-white mb-4">All Datasets</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-white/10 text-[10px] font-black uppercase tracking-widest text-zinc-500">
                <th className="text-left py-3 px-4">Dataset</th>
                <th className="text-left py-3 px-4">Privacy</th>
                <th className="text-left py-3 px-4">Features</th>
                <th className="text-right py-3 px-4">Rows</th>
                <th className="text-right py-3 px-4">Columns</th>
                <th className="text-left py-3 px-4">Compliance</th>
                <th className="text-right py-3 px-4">Actions</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} onClick={() => setSelected(r)}
                  className="border-b border-white/5 hover:bg-white/5 transition-colors cursor-pointer">
                  <td className="py-3 px-4 font-bold text-white">{r.name}</td>
                  <td className="py-3 px-4">
                    <span className={cn("px-2 py-0.5 rounded-full text-xs font-medium border", privacyColor(r.privacy))}>
                      {r.privacy}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-zinc-300">{r.features}</td>
                  <td className="py-3 px-4 text-right text-zinc-300">{r.rows.toLocaleString()}</td>
                  <td className="py-3 px-4 text-right text-zinc-300">{r.columns}</td>
                  <td className="py-3 px-4">
                    <span className={cn("px-2 py-0.5 rounded-full text-xs font-medium border", complianceColor(r.compliance))}>
                      {r.compliance}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right">
                    <button className="px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 text-zinc-400 text-xs font-bold hover:text-white hover:bg-white/10 transition-all">
                      View
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {selected && renderDrawer(selected)}
    </div>
  )
}
