"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import {
  Brain,
  Plus,
  Search,
  Trash2,
  Edit,
  Settings,
  FlaskConical,
  Sparkles,
  FileCode,
} from "lucide-react"
import { useModels } from "@/hooks/use-models"
import { cn } from "@/lib/utils"

const frameworkIcons: Record<string, React.ReactNode> = {
  sklearn: <FlaskConical className="h-4 w-4" />,
  xgboost: <Brain className="h-4 w-4" />,
  pytorch: <Sparkles className="h-4 w-4" />,
  transformers: <FileCode className="h-4 w-4" />,
  lightgbm: <Brain className="h-4 w-4" />,
}

function ModelSkeleton() {
  return (
    <div className="glass rounded-xl p-5 animate-pulse space-y-4">
      <div className="flex items-center gap-4">
        <div className="h-12 w-12 rounded-lg bg-white/5" />
        <div className="space-y-2 flex-1">
          <div className="h-4 w-32 bg-white/5 rounded" />
          <div className="h-3 w-24 bg-white/5 rounded" />
        </div>
      </div>
      <div className="flex gap-2">
        <div className="h-6 w-16 bg-white/5 rounded-full" />
        <div className="h-6 w-16 bg-white/5 rounded-full" />
      </div>
      <div className="h-3 w-40 bg-white/5 rounded" />
    </div>
  )
}

export default function ModelsPage() {
  const router = useRouter()
  const [search, setSearch] = useState("")
  const { data: models, isLoading, error } = useModels()

  const filtered = models.filter(
    (m) =>
      m.name.toLowerCase().includes(search.toLowerCase()) ||
      m.framework.toLowerCase().includes(search.toLowerCase())
  )

  const statusColor = (status: string, score?: number) => {
    if (status === "drift" || (score !== undefined && score > 0.2)) return "border-l-rose-500"
    if (score !== undefined && score > 0.1) return "border-l-amber-400"
    if (status === "active") return "border-l-emerald-400"
    return "border-l-zinc-600"
  }

  const statusBadge = (status: string, score?: number) => {
    if (status === "drift" || (score !== undefined && score > 0.2))
      return { label: "Drift", class: "bg-rose-500/20 text-rose-400 border-rose-500/30" }
    if (score !== undefined && score > 0.1)
      return { label: "Warning", class: "bg-amber-400/20 text-amber-400 border-amber-400/30" }
    if (status === "active")
      return { label: "Active", class: "bg-emerald-400/20 text-emerald-400 border-emerald-400/30" }
    return { label: "Inactive", class: "bg-zinc-500/20 text-zinc-400 border-zinc-500/30" }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Models</h1>
          <p className="text-sm text-zinc-400 mt-1">Register and manage your ML models</p>
        </div>
        <button
          onClick={() => router.push("/models/new")}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-emerald-400 text-zinc-950 rounded-xl font-medium hover:bg-emerald-300 transition-colors"
        >
          <Plus className="h-4 w-4" />
          Register Model
        </button>
      </div>

      {/* Error */}
      {error && (
        <div className="glass rounded-xl p-4 border-l-4 border-l-rose-500">
          <p className="text-rose-400 text-sm">{error}</p>
          <button onClick={() => window.location.reload()} className="text-sm text-zinc-400 underline mt-1">
            Retry
          </button>
        </div>
      )}

      {/* Search */}
      <div className="glass rounded-xl p-1 flex items-center gap-2">
        <Search className="h-4 w-4 text-zinc-500 ml-3" />
        <input
          type="text"
          placeholder="Search models..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="flex-1 bg-transparent border-none outline-none text-white placeholder-zinc-500 py-2 pr-3"
        />
      </div>

      {/* Loading */}
      {isLoading && (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <ModelSkeleton key={i} />
          ))}
        </div>
      )}

      {/* Grid */}
      {!isLoading && !error && (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((model) => {
            const badge = statusBadge(model.status, model.driftScore)
            return (
              <div
                key={model.id}
                className={cn(
                  "glass rounded-xl p-5 transition-all duration-300 glass-hover border-l-4",
                  statusColor(model.status, model.driftScore)
                )}
              >
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className="h-12 w-12 rounded-lg bg-white/5 flex items-center justify-center text-zinc-400">
                      {frameworkIcons[model.framework.toLowerCase()] || <Brain className="h-4 w-4" />}
                    </div>
                    <div>
                      <h3 className="font-semibold text-white">{model.name}</h3>
                      <p className="text-sm text-zinc-500">
                        {model.type} &bull; {model.framework}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 mb-3">
                  <span className={cn("px-2.5 py-0.5 rounded-full text-xs font-medium border", badge.class)}>
                    {badge.label}
                  </span>
                  {model.driftScore !== undefined && (
                    <span className="text-xs text-zinc-500">
                      Drift: {(model.driftScore * 100).toFixed(0)}%
                    </span>
                  )}
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-white/5">
                  <span className="text-xs text-zinc-600">
                    Updated {model.lastUpdated}
                  </span>
                  <div className="flex items-center gap-1">
                    <button className="p-1.5 rounded-lg hover:bg-white/5 text-zinc-500 hover:text-white transition-colors">
                      <Edit className="h-3.5 w-3.5" />
                    </button>
                    <button className="p-1.5 rounded-lg hover:bg-white/5 text-zinc-500 hover:text-white transition-colors">
                      <Settings className="h-3.5 w-3.5" />
                    </button>
                    <button className="p-1.5 rounded-lg hover:bg-white/5 text-zinc-500 hover:text-rose-400 transition-colors">
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <button
                  onClick={() => router.push(`/models/${model.id}`)}
                  className="mt-3 text-xs text-emerald-400 hover:text-emerald-300 transition-colors"
                >
                  View details &rarr;
                </button>
              </div>
            )
          })}
        </div>
      )}

      {/* Empty */}
      {!isLoading && !error && filtered.length === 0 && (
        <div className="glass rounded-xl p-12 text-center">
          <Brain className="h-12 w-12 mx-auto mb-4 text-zinc-600" />
          <h3 className="text-lg font-semibold text-white mb-2">No models found</h3>
          <p className="text-sm text-zinc-500 mb-4">
            {search ? "Try a different search term" : "Register your first model to start monitoring"}
          </p>
          {!search && (
            <button
              onClick={() => router.push("/models/new")}
              className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-400 text-zinc-950 rounded-xl font-medium hover:bg-emerald-300 transition-colors"
            >
              <Plus className="h-4 w-4" />
              Register Model
            </button>
          )}
        </div>
      )}
    </div>
  )
}
