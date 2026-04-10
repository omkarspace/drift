"use client"

import { useState } from "react"
import { Key, Plus, Trash2, Copy, Check, Clock, Globe } from "lucide-react"
import { EmptyState } from "@/components/ui/empty-state"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { toast } from "sonner"

interface APIKey {
  id: string
  name: string
  prefix: string
  created_at: string
  last_used_at?: string
}

export function APIKeysSettings() {
  const [keys, setKeys] = useState<APIKey[]>([
    {
      id: "1",
      name: "Production SDK",
      prefix: "dp_live_...",
      created_at: "2024-03-10T12:00:00Z",
      last_used_at: "2h ago"
    },
    {
      id: "2",
      name: "Staging Pipeline",
      prefix: "dp_test_...",
      created_at: "2024-04-01T09:30:00Z",
      last_used_at: "1d ago"
    }
  ])

  const [copyingId, setCopyingId] = useState<string | null>(null)

  const handleCopy = (id: string) => {
    setCopyingId(id)
    toast.success("Key prefix copied to clipboard")
    setTimeout(() => setCopyingId(null), 2000)
  }

  if (keys.length === 0) {
    return (
      <EmptyState
        icon={Key}
        title="No API Keys"
        description="Create your first API key to start sending model data from your Python scripts or CI/CD pipelines."
        action={{ label: "Generate Key", onClick: () => toast.info("Create Key flow started") }}
        accentColor="oklch(0.65 0.2 250)"
      />
    )
  }

  return (
    <div className="space-y-6 animate-fade-in-up">
      <div className="flex items-center justify-between">
        <div className="space-y-1">
          <h2 className="text-xl font-bold tracking-tight">API Keys</h2>
          <p className="text-sm text-muted-foreground">Manage keys for the Darpan SDK and Mirror CLI.</p>
        </div>
        <Button className="rounded-xl shadow-sm gap-2">
          <Plus className="w-4 h-4" />
          Generate Key
        </Button>
      </div>

      <div className="glass-strong rounded-2xl border border-border/40 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-muted/30 border-b border-border/40">
              <tr>
                <th className="px-6 py-4 font-semibold text-muted-foreground uppercase tracking-wider text-[10px]">Name</th>
                <th className="px-6 py-4 font-semibold text-muted-foreground uppercase tracking-wider text-[10px]">Key Prefix</th>
                <th className="px-6 py-4 font-semibold text-muted-foreground uppercase tracking-wider text-[10px]">Created</th>
                <th className="px-6 py-4 font-semibold text-muted-foreground uppercase tracking-wider text-[10px]">Usage</th>
                <th className="px-6 py-4 text-right"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/20">
              {keys.map((key) => (
                <tr key={key.id} className="group hover:bg-muted/10 transition-colors">
                  <td className="px-6 py-4 font-medium">{key.name}</td>
                  <td className="px-6 py-4 font-mono text-xs text-muted-foreground">
                    <div className="flex items-center gap-2">
                      <span className="bg-muted/50 px-2 py-1 rounded border border-border/50">{key.prefix}</span>
                      <button 
                        onClick={() => handleCopy(key.id)}
                        className="opacity-0 group-hover:opacity-100 transition-opacity p-1.5 hover:bg-muted rounded text-muted-foreground hover:text-foreground"
                      >
                        {copyingId === key.id ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-muted-foreground">
                    <div className="flex items-center gap-2">
                      <Clock className="w-3.5 h-3.5 opacity-50" />
                      {new Date(key.created_at).toLocaleDateString()}
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    {key.last_used_at ? (
                      <Badge variant="secondary" className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20 text-[10px] uppercase font-bold px-2 py-0">
                        {key.last_used_at}
                      </Badge>
                    ) : (
                      <span className="text-muted-foreground/40 text-xs italic">Never used</span>
                    )}
                  </td>
                  <td className="px-6 py-4 text-right">
                    <button className="text-muted-foreground/40 hover:text-red-500 transition-colors p-2 hover:bg-red-50 dark:hover:bg-red-950/20 rounded-lg">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
