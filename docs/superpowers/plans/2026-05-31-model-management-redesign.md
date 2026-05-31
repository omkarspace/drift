# Model Management Pages Redesign — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Redesign /models, /drift, /health pages with glassmorphic design system, sidebar layout, and data hooks.

**Architecture:** Next.js route group `(dashboard-pages)` shares a single DashboardLayout wrapper. Three new hooks encapsulate API calls. Each page gets a full glass redesign with loading/empty/error states.

**Tech Stack:** Next.js 14 App Router, Tailwind CSS v4, glass utility, lucide-react icons, framer-motion (optional), existing APIClient.

---

### Task 1: Route group layout

**Files:**
- Create: `frontend/app/(dashboard-pages)/layout.tsx`

- [ ] **Create layout that wraps with DashboardLayout**

```tsx
"use client"

import { DashboardLayout } from "@/components/dashboard/dashboard-layout"

export default function DashboardPagesLayout({ children }: { children: React.ReactNode }) {
  return <DashboardLayout>{children}</DashboardLayout>
}
```

- [ ] **Verify no build errors**

Run: `cd frontend && npm run build 2>&1 | head -20`
Expected: clean build, no errors

---

### Task 2: Models list hook

**Files:**
- Create: `frontend/hooks/use-models.ts`

- [ ] **Create the hook**

```tsx
"use client"

import { useState, useEffect, useCallback } from "react"
import { api } from "@/lib/api"
import type { ModelListResponse } from "@/types/api"

export interface ModelItem {
  id: string
  name: string
  version: string
  type: string
  framework: string
  status: string
  driftScore?: number
  lastUpdated: string
  predictionsCount: number
}

export function useModels() {
  const [data, setData] = useState<ModelItem[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetch = useCallback(async () => {
    setIsLoading(true)
    setError(null)
    try {
      const res = await api.listModels()
      const items: ModelItem[] = res.models.map((m) => ({
        id: m.model_id,
        name: m.name,
        version: m.version,
        type: m.model_type,
        framework: m.framework,
        status: m.status,
        lastUpdated: m.registered_at,
        predictionsCount: m.predictions_count,
      }))
      setData(items)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load models")
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => { fetch() }, [fetch])

  return { data, isLoading, error, refetch: fetch }
}
```

- [ ] **Verify file syntax**

Run: `cd frontend && npx tsc --noEmit --pretty frontend/hooks/use-models.ts 2>&1`
Expected: no type errors

---

### Task 3: Model detail hook

**Files:**
- Create: `frontend/hooks/use-model-detail.ts`

- [ ] **Create the hook**

```tsx
"use client"

import { useState, useEffect, useCallback } from "react"
import { api } from "@/lib/api"
import type { ModelRegisterResponse } from "@/types/api"

export interface ModelDetail {
  id: string
  name: string
  version: string
  status: string
  message: string
}

export function useModelDetail(modelId: string | undefined) {
  const [data, setData] = useState<ModelDetail | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetch = useCallback(async () => {
    if (!modelId) return
    setIsLoading(true)
    setError(null)
    try {
      const res = await api.getModelDetails(modelId)
      setData({
        id: res.model_id,
        name: res.name,
        version: res.version,
        status: res.status,
        message: res.message,
      })
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load model")
    } finally {
      setIsLoading(false)
    }
  }, [modelId])

  useEffect(() => { fetch() }, [fetch])

  return { data, isLoading, error, refetch: fetch }
}
```

- [ ] **Verify file syntax**

Run: `cd frontend && npx tsc --noEmit --pretty frontend/hooks/use-model-detail.ts 2>&1`
Expected: no type errors

---

### Task 4: Drift data hook

**Files:**
- Create: `frontend/hooks/use-drift-data.ts`

- [ ] **Create the hook**

```tsx
"use client"

import { useState, useEffect, useCallback } from "react"
import { api } from "@/lib/api"

export interface DriftItem {
  modelId: string
  modelName: string
  score: number
  status: string
  lastChecked: string
}

export interface DriftData {
  models: DriftItem[]
  overallScore: number
  overallStatus: string
  message: string
}

export function useDriftData() {
  const [data, setData] = useState<DriftData | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetch = useCallback(async () => {
    setIsLoading(true)
    setError(null)
    try {
      const [reflection, health] = await Promise.all([
        api.getReflectionScore(),
        api.getModelHealth(),
      ])
      setData({
        models: health.map((m) => ({
          modelId: m.id,
          modelName: m.name,
          score: m.score,
          status: m.status,
          lastChecked: m.lastChecked,
        })),
        overallScore: reflection.score,
        overallStatus: reflection.status,
        message: reflection.message,
      })
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load drift data")
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => { fetch() }, [fetch])

  return { data, isLoading, error, refetch: fetch }
}
```

- [ ] **Verify file syntax**

Run: `cd frontend && npx tsc --noEmit --pretty frontend/hooks/use-drift-data.ts 2>&1`
Expected: no type errors

---

### Task 5: Models list page

**Files:**
- Create: `frontend/app/(dashboard-pages)/models/page.tsx`

- [ ] **Create the glass redesigned models page**

```tsx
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
```

- [ ] **Verify syntax**

Run: `cd frontend && npx tsc --noEmit --pretty 2>&1 | head -30`
Expected: no errors

---

### Task 6: Models new page

**Files:**
- Create: `frontend/app/(dashboard-pages)/models/new/page.tsx`

- [ ] **Create the glass redesigned register model page**

```tsx
"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import {
  ArrowLeft,
  Brain,
  FlaskConical,
  Sparkles,
  FileCode,
  Upload,
  CheckCircle2,
  AlertCircle,
} from "lucide-react"
import { cn } from "@/lib/utils"

const frameworks = [
  { id: "sklearn", name: "scikit-learn", icon: FlaskConical },
  { id: "xgboost", name: "XGBoost", icon: Brain },
  { id: "lightgbm", name: "LightGBM", icon: Brain },
  { id: "pytorch", name: "PyTorch", icon: Sparkles },
  { id: "transformers", name: "Transformers", icon: FileCode },
]

export default function NewModelPage() {
  const router = useRouter()
  const [step, setStep] = useState(1)
  const [name, setName] = useState("")
  const [selectedFramework, setSelectedFramework] = useState("")
  const [modelType, setModelType] = useState("")
  const [version, setVersion] = useState("1.0.0")
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async () => {
    setSubmitting(true)
    await new Promise((r) => setTimeout(r, 1000))
    setSubmitting(false)
    router.push("/models")
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {/* Back */}
      <button
        onClick={() => router.back()}
        className="flex items-center gap-2 text-sm text-zinc-400 hover:text-white transition-colors"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to models
      </button>

      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-white">Register Model</h1>
        <p className="text-sm text-zinc-400 mt-1">Add a new ML model to monitoring</p>
      </div>

      {/* Steps */}
      <div className="flex items-center gap-2 text-sm">
        {[1, 2, 3].map((s) => (
          <div key={s} className="flex items-center gap-2">
            <div
              className={cn(
                "w-8 h-8 rounded-full flex items-center justify-center text-xs font-medium transition-colors",
                step === s
                  ? "bg-emerald-400 text-zinc-950"
                  : step > s
                  ? "bg-emerald-400/20 text-emerald-400"
                  : "bg-white/5 text-zinc-500"
              )}
            >
              {step > s ? <CheckCircle2 className="h-4 w-4" /> : s}
            </div>
            <span className={cn(step === s ? "text-white" : "text-zinc-500")}>
              {s === 1 ? "Details" : s === 2 ? "Framework" : "Confirm"}
            </span>
            {s < 3 && <div className="w-8 h-px bg-white/10" />}
          </div>
        ))}
      </div>

      {/* Step 1: Basic Info */}
      {step === 1 && (
        <div className="glass rounded-xl p-6 space-y-4">
          <div>
            <label className="text-sm text-zinc-400 mb-1.5 block">Model Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Churn Prediction v2"
              className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-2.5 text-white placeholder-zinc-600 outline-none focus:border-emerald-400/50 transition-colors"
            />
          </div>
          <div>
            <label className="text-sm text-zinc-400 mb-1.5 block">Model Type</label>
            <select
              value={modelType}
              onChange={(e) => setModelType(e.target.value)}
              className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-2.5 text-white outline-none focus:border-emerald-400/50 transition-colors"
            >
              <option value="" disabled>Select type</option>
              <option value="Classification">Classification</option>
              <option value="Regression">Regression</option>
              <option value="Ranking">Ranking</option>
              <option value="NLP">NLP</option>
              <option value="Other">Other</option>
            </select>
          </div>
          <div>
            <label className="text-sm text-zinc-400 mb-1.5 block">Version</label>
            <input
              type="text"
              value={version}
              onChange={(e) => setVersion(e.target.value)}
              placeholder="1.0.0"
              className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-2.5 text-white placeholder-zinc-600 outline-none focus:border-emerald-400/50 transition-colors"
            />
          </div>
          <div className="flex justify-end">
            <button
              onClick={() => setStep(2)}
              disabled={!name || !modelType}
              className="px-4 py-2 bg-emerald-400 text-zinc-950 rounded-lg font-medium hover:bg-emerald-300 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Next
            </button>
          </div>
        </div>
      )}

      {/* Step 2: Framework */}
      {step === 2 && (
        <div className="glass rounded-xl p-6 space-y-4">
          <p className="text-sm text-zinc-400">Select the framework used to train this model</p>
          <div className="grid grid-cols-2 gap-3">
            {frameworks.map((fw) => {
              const Icon = fw.icon
              const selected = selectedFramework === fw.id
              return (
                <button
                  key={fw.id}
                  onClick={() => setSelectedFramework(fw.id)}
                  className={cn(
                    "flex items-center gap-3 p-4 rounded-xl border transition-all",
                    selected
                      ? "border-emerald-400/50 bg-emerald-400/10"
                      : "border-white/10 bg-white/5 hover:border-white/20"
                  )}
                >
                  <Icon className="h-5 w-5 text-zinc-400" />
                  <span className="text-sm text-white">{fw.name}</span>
                </button>
              )
            })}
          </div>
          <div className="flex justify-between">
            <button onClick={() => setStep(1)} className="text-sm text-zinc-400 hover:text-white transition-colors">
              Back
            </button>
            <button
              onClick={() => setStep(3)}
              disabled={!selectedFramework}
              className="px-4 py-2 bg-emerald-400 text-zinc-950 rounded-lg font-medium hover:bg-emerald-300 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Next
            </button>
          </div>
        </div>
      )}

      {/* Step 3: Confirm */}
      {step === 3 && (
        <div className="glass rounded-xl p-6 space-y-4">
          <h3 className="text-white font-semibold">Review & Register</h3>
          <div className="space-y-3">
            {[
              { label: "Name", value: name },
              { label: "Type", value: modelType },
              { label: "Framework", value: frameworks.find((f) => f.id === selectedFramework)?.name },
              { label: "Version", value: version },
            ].map((item) => (
              <div key={item.label} className="flex justify-between py-2 border-b border-white/5">
                <span className="text-sm text-zinc-400">{item.label}</span>
                <span className="text-sm text-white">{item.value}</span>
              </div>
            ))}
          </div>
          <div className="flex justify-between pt-2">
            <button onClick={() => setStep(2)} className="text-sm text-zinc-400 hover:text-white transition-colors">
              Back
            </button>
            <button
              onClick={handleSubmit}
              disabled={submitting}
              className="inline-flex items-center gap-2 px-6 py-2.5 bg-emerald-400 text-zinc-950 rounded-xl font-medium hover:bg-emerald-300 transition-colors disabled:opacity-50"
            >
              {submitting ? "Registering..." : "Register Model"}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
```

- [ ] **Verify syntax**

Run: `cd frontend && npx tsc --noEmit --pretty 2>&1 | head -30`
Expected: no errors

---

### Task 7: Model detail page

**Files:**
- Create: `frontend/app/(dashboard-pages)/models/[id]/page.tsx`

- [ ] **Create the new model detail page**

```tsx
"use client"

import { use } from "react"
import { useRouter } from "next/navigation"
import {
  ArrowLeft,
  Activity,
  Clock,
  TrendingUp,
  Zap,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Brain,
} from "lucide-react"
import { MirrorRing } from "@/components/dashboard/MirrorRing"
import { DashboardTabs, DashboardTab } from "@/components/dashboard/DashboardTabs"
import { MetricCard } from "@/components/dashboard/MetricCard"
import { useModelDetail } from "@/hooks/use-model-detail"
import { cn } from "@/lib/utils"

export default function ModelDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const router = useRouter()
  const { data: model, isLoading, error } = useModelDetail(id)

  const tabs: DashboardTab[] = [
    { id: "overview", label: "Overview" },
    { id: "drift", label: "Drift" },
    { id: "health", label: "Health" },
    { id: "config", label: "Configuration" },
  ]

  if (isLoading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-6 w-24 bg-white/5 rounded" />
        <div className="glass rounded-xl p-6 space-y-4">
          <div className="h-8 w-48 bg-white/5 rounded" />
          <div className="h-4 w-32 bg-white/5 rounded" />
          <div className="grid grid-cols-4 gap-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-24 bg-white/5 rounded-xl" />
            ))}
          </div>
        </div>
      </div>
    )
  }

  if (error || !model) {
    return (
      <div className="glass rounded-xl p-6 text-center">
        <AlertTriangle className="h-12 w-12 mx-auto mb-4 text-rose-400" />
        <h2 className="text-lg font-semibold text-white mb-2">Model not found</h2>
        <p className="text-sm text-zinc-400 mb-4">{error || "Could not load model details"}</p>
        <button
          onClick={() => router.push("/models")}
          className="text-emerald-400 hover:text-emerald-300 transition-colors"
        >
          &larr; Back to models
        </button>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Back */}
      <button
        onClick={() => router.push("/models")}
        className="flex items-center gap-2 text-sm text-zinc-400 hover:text-white transition-colors"
      >
        <ArrowLeft className="h-4 w-4" />
        All models
      </button>

      {/* Hero */}
      <div className="glass rounded-2xl p-6 relative overflow-hidden">
        <div className="gradient-orb w-64 h-64 bg-emerald-400/5 top-[-80px] left-[-80px]" />
        <div className="relative z-10">
          <div className="flex items-start justify-between mb-6">
            <div className="flex items-center gap-4">
              <div className="relative">
                <MirrorRing score={0.85} size="lg" />
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className="text-3xl font-bold text-white">85</span>
                </div>
              </div>
              <div>
                <h1 className="text-2xl font-bold text-white">{model.name}</h1>
                <p className="text-sm text-zinc-400 mt-1">v{model.version} &bull; {model.status}</p>
              </div>
            </div>
            <span className={cn(
              "px-3 py-1 rounded-full text-xs font-medium border",
              model.status === "active" ? "bg-emerald-400/20 text-emerald-400 border-emerald-400/30" :
              "bg-amber-400/20 text-amber-400 border-amber-400/30"
            )}>
              {model.status}
            </span>
          </div>

          {/* Vitals */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <MetricCard title="Latency" value={0.045} unit="ms" thresholds={{ warning: 0.1, critical: 0.05 }} />
            <MetricCard title="Error Rate" value={0.01} unit="%" thresholds={{ warning: 0.05, critical: 0.02 }} inverse />
            <MetricCard title="Uptime" value={0.999} unit="%" thresholds={{ warning: 0.95, critical: 0.99 }} />
            <MetricCard title="Throughput" value={0.85} unit="req/s" thresholds={{ warning: 0.5, critical: 0.3 }} />
          </div>
        </div>
      </div>

      {/* Tabs */}
      <DashboardTabs tabs={tabs} defaultTab="overview">
        {(activeTab) => (
          <div className="min-h-[300px]">
            {activeTab === "overview" && (
              <div className="glass rounded-xl p-6">
                <h3 className="text-lg font-semibold text-white mb-4">Performance Overview</h3>
                <p className="text-sm text-zinc-400">
                  Performance metrics and prediction activity will display here.
                </p>
              </div>
            )}
            {activeTab === "drift" && (
              <div className="glass rounded-xl p-6">
                <h3 className="text-lg font-semibold text-white mb-4">Drift Analysis</h3>
                <p className="text-sm text-zinc-400">
                  Per-feature drift breakdown and timeline will display here.
                </p>
              </div>
            )}
            {activeTab === "health" && (
              <div className="glass rounded-xl p-6">
                <h3 className="text-lg font-semibold text-white mb-4">Component Health</h3>
                <p className="text-sm text-zinc-400">
                  Component-level health, latency, and error breakdown will display here.
                </p>
              </div>
            )}
            {activeTab === "config" && (
              <div className="glass rounded-xl p-6">
                <h3 className="text-lg font-semibold text-white mb-4">Configuration</h3>
                <div className="space-y-3">
                  {[
                    { label: "Model ID", value: model.id },
                    { label: "Version", value: model.version },
                    { label: "Status", value: model.status },
                    { label: "Registered", value: "N/A" },
                  ].map((item) => (
                    <div key={item.label} className="flex justify-between py-2 border-b border-white/5">
                      <span className="text-sm text-zinc-400">{item.label}</span>
                      <span className="text-sm text-white">{item.value}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </DashboardTabs>
    </div>
  )
}
```

- [ ] **Verify the DashboardTabs import works**

```bash
cd frontend && head -5 components/dashboard/DashboardTabs.tsx
```

Expected: exports `DashboardTabs` and `DashboardTab` types

- [ ] **Verify syntax**

Run: `cd frontend && npx tsc --noEmit --pretty 2>&1 | head -30`
Expected: no errors

---

### Task 8: Drift page

**Files:**
- Create: `frontend/app/(dashboard-pages)/drift/page.tsx`

- [ ] **Create the glass redesigned drift viewer**

```tsx
"use client"

import { useState } from "react"
import {
  Activity,
  TrendingUp,
  TrendingDown,
  Minus,
  Clock,
  AlertTriangle,
} from "lucide-react"
import { MirrorRing } from "@/components/dashboard/MirrorRing"
import { TimeRangePicker } from "@/components/dashboard/TimeRangePicker"
import { useDriftData } from "@/hooks/use-drift-data"
import { cn } from "@/lib/utils"

const featureDriftData = [
  { feature: "feature_income", score: 0.08, trend: "up" as const },
  { feature: "feature_age", score: 0.03, trend: "stable" as const },
  { feature: "feature_credit_score", score: 0.22, trend: "up" as const },
  { feature: "feature_loan_amount", score: 0.05, trend: "down" as const },
  { feature: "feature_employment_length", score: 0.01, trend: "stable" as const },
]

const driftEvents = [
  { model: "Fraud Detector", feature: "feature_credit_score", from: "0.08", to: "0.22", time: "2 mins ago", severity: "critical" as const },
  { model: "Churn Predictor", feature: "feature_income", from: "0.04", to: "0.08", time: "15 mins ago", severity: "warning" as const },
  { model: "Fraud Detector", feature: "feature_age", from: "0.01", to: "0.03", time: "1 hour ago", severity: "info" as const },
]

function DriftBar({ label, score }: { label: string; score: number }) {
  const color = score > 0.2 ? "bg-rose-500" : score > 0.1 ? "bg-amber-400" : "bg-emerald-400"
  return (
    <div className="flex items-center gap-3">
      <span className="text-sm text-zinc-400 w-40 flex-shrink-0">{label}</span>
      <div className="flex-1 h-2 rounded-full bg-white/5 overflow-hidden">
        <div className={cn("h-full rounded-full transition-all duration-700", color)} style={{ width: `${Math.min(score * 100, 100)}%` }} />
      </div>
      <span className="text-sm text-zinc-500 w-12 text-right">{(score * 100).toFixed(0)}%</span>
    </div>
  )
}

export default function DriftPage() {
  const [timeRange, setTimeRange] = useState("24h")
  const { data, isLoading, error } = useDriftData()

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Drift</h1>
          <p className="text-sm text-zinc-400 mt-1">Monitor feature and model drift across your deployments</p>
        </div>
        <TimeRangePicker value={timeRange} onChange={setTimeRange} />
      </div>

      {/* Summary */}
      <div className="glass rounded-2xl p-6 relative overflow-hidden">
        <div className="gradient-orb w-64 h-64 bg-emerald-400/5 top-[-80px] left-[-80px]" />
        <div className="relative z-10 flex items-center gap-6">
          <div className="relative">
            <MirrorRing score={data?.overallScore ?? 0} size="lg" />
            <div className="absolute inset-0 flex items-center justify-center">
              <span className="text-3xl font-bold text-white">{data?.overallScore ?? "--"}</span>
            </div>
          </div>
          <div>
            <p className="text-sm text-zinc-500 mb-1">Reflection Score</p>
            <p className={cn(
              "text-lg font-semibold",
              data?.overallStatus === "healthy" ? "text-emerald-400" :
              data?.overallStatus === "warning" ? "text-amber-400" : "text-rose-400"
            )}>
              {isLoading ? "Loading..." : data?.message || "All models stable"}
            </p>
            <p className="text-xs text-zinc-500 mt-1">{data?.models.length || 0} models monitored</p>
          </div>
        </div>
      </div>

      {/* Two-panel */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Feature Drift */}
        <div className="glass rounded-xl p-6">
          <h3 className="text-lg font-semibold text-white mb-4">Feature Drift</h3>
          {isLoading ? (
            <div className="space-y-3 animate-pulse">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="h-6 bg-white/5 rounded" />
              ))}
            </div>
          ) : (
            <div className="space-y-4">
              {featureDriftData.map((d) => (
                <DriftBar key={d.feature} label={d.feature} score={d.score} />
              ))}
            </div>
          )}
        </div>

        {/* Model Drift */}
        <div className="glass rounded-xl p-6">
          <h3 className="text-lg font-semibold text-white mb-4">Model Drift</h3>
          {isLoading ? (
            <div className="space-y-3 animate-pulse">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="h-12 bg-white/5 rounded" />
              ))}
            </div>
          ) : data?.models.length === 0 ? (
            <div className="text-center py-8">
              <Activity className="h-8 w-8 mx-auto mb-2 text-zinc-600" />
              <p className="text-sm text-zinc-500">No drift detected</p>
            </div>
          ) : (
            <div className="space-y-3">
              {data?.models.map((m) => (
                <div key={m.modelId} className="flex items-center justify-between py-2 border-b border-white/5 last:border-0">
                  <div>
                    <p className="text-sm text-white font-medium">{m.modelName}</p>
                    <p className="text-xs text-zinc-500">{m.lastChecked}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={cn(
                      "text-sm font-medium",
                      m.status === "healthy" ? "text-emerald-400" :
                      m.status === "degraded" ? "text-amber-400" : "text-rose-400"
                    )}>
                      {(m.score * 100).toFixed(0)}%
                    </span>
                    {m.score > 0.1 ? (
                      <TrendingUp className="h-4 w-4 text-rose-400" />
                    ) : m.score > 0.05 ? (
                      <Minus className="h-4 w-4 text-amber-400" />
                    ) : (
                      <TrendingDown className="h-4 w-4 text-emerald-400" />
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Timeline */}
      <div className="glass rounded-xl p-6">
        <h3 className="text-lg font-semibold text-white mb-4">Drift Timeline</h3>
        <div className="space-y-3">
          {driftEvents.map((event, i) => (
            <div key={i} className="flex items-center justify-between py-3 border-b border-white/5 last:border-0">
              <div className="flex items-center gap-3">
                <div className={cn(
                  "w-2 h-2 rounded-full",
                  event.severity === "critical" ? "bg-rose-500" :
                  event.severity === "warning" ? "bg-amber-400" : "bg-emerald-400"
                )} />
                <div>
                  <p className="text-sm text-white">
                    <span className="font-medium">{event.model}</span> &mdash; {event.feature}
                  </p>
                  <p className="text-xs text-zinc-500">
                    {event.from} &rarr; {event.to}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className={cn(
                  "px-2 py-0.5 rounded text-xs font-medium",
                  event.severity === "critical" ? "bg-rose-500/20 text-rose-400" :
                  event.severity === "warning" ? "bg-amber-400/20 text-amber-400" :
                  "bg-emerald-400/20 text-emerald-400"
                )}>
                  {event.severity}
                </span>
                <span className="text-xs text-zinc-500 flex items-center gap-1">
                  <Clock className="h-3 w-3" />
                  {event.time}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
```

- [ ] **Verify syntax**

Run: `cd frontend && npx tsc --noEmit --pretty 2>&1 | head -30`
Expected: no errors

---

### Task 9: Health page

**Files:**
- Create: `frontend/app/(dashboard-pages)/health/page.tsx`

- [ ] **Create the glass redesigned health page**

```tsx
"use client"

import { useState } from "react"
import {
  Activity,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Clock,
  Zap,
  Server,
  Database,
  RefreshCw,
} from "lucide-react"
import { MirrorRing } from "@/components/dashboard/MirrorRing"
import { MetricCard } from "@/components/dashboard/MetricCard"
import { cn } from "@/lib/utils"

interface ComponentHealth {
  name: string
  status: "healthy" | "degraded" | "unhealthy"
  message: string
}

interface ModelHealth {
  modelId: string
  status: string
  score: number
  uptime: number
  latency: number
  errorRate: number
}

const systemComponents: ComponentHealth[] = [
  { name: "API", status: "healthy", message: "API responding normally" },
  { name: "Database", status: "healthy", message: "PostgreSQL connection healthy" },
  { name: "Cache", status: "healthy", message: "Redis connected" },
  { name: "Background Jobs", status: "healthy", message: "No backlog" },
]

const mockModels: ModelHealth[] = [
  { modelId: "Churn Prediction v2", status: "healthy", score: 0.92, uptime: 99.9, latency: 45, errorRate: 0.01 },
  { modelId: "Fraud Detector", status: "degraded", score: 0.65, uptime: 98.5, latency: 180, errorRate: 0.04 },
  { modelId: "Recommendation Engine", status: "healthy", score: 0.89, uptime: 99.8, latency: 62, errorRate: 0.02 },
]

const statusIcon = (status: string) => {
  switch (status) {
    case "healthy": return <CheckCircle2 className="h-5 w-5 text-emerald-400" />
    case "degraded": return <AlertTriangle className="h-5 w-5 text-amber-400" />
    case "unhealthy": return <XCircle className="h-5 w-5 text-rose-400" />
    default: return <Activity className="h-5 w-5 text-zinc-500" />
  }
}

const statusBorder = (status: string) => {
  switch (status) {
    case "healthy": return "border-l-emerald-400"
    case "degraded": return "border-l-amber-400"
    case "unhealthy": return "border-l-rose-500"
    default: return "border-l-zinc-600"
  }
}

export default function HealthPage() {
  const [refreshing, setRefreshing] = useState(false)
  const [expanded, setExpanded] = useState<string | null>(null)

  const handleRefresh = async () => {
    setRefreshing(true)
    await new Promise((r) => setTimeout(r, 1000))
    setRefreshing(false)
  }

  const healthy = mockModels.filter((m) => m.status === "healthy").length
  const degraded = mockModels.filter((m) => m.status === "degraded").length
  const unhealthy = mockModels.filter((m) => m.status === "unhealthy").length
  const overallScore = mockModels.reduce((a, m) => a + m.score, 0) / mockModels.length

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">System Health</h1>
          <p className="text-sm text-zinc-400 mt-1">Monitor model and infrastructure health</p>
        </div>
        <button
          onClick={handleRefresh}
          disabled={refreshing}
          className="inline-flex items-center gap-2 px-4 py-2 glass rounded-xl text-sm text-zinc-400 hover:text-white transition-colors"
        >
          <RefreshCw className={cn("h-4 w-4", refreshing && "animate-spin")} />
          Refresh
        </button>
      </div>

      {/* Overall Status */}
      <div className="glass rounded-2xl p-6 relative overflow-hidden">
        <div className="gradient-orb w-64 h-64 bg-emerald-400/5 top-[-80px] left-[-80px]" />
        <div className="relative z-10 flex items-center gap-6">
          <div className="relative">
            <MirrorRing score={overallScore} size="lg" />
            <div className="absolute inset-0 flex items-center justify-center">
              <span className="text-3xl font-bold text-white">{(overallScore * 100).toFixed(0)}</span>
            </div>
          </div>
          <div>
            <p className="text-sm text-zinc-500 mb-1">Overall Health</p>
            <p className={cn(
              "text-lg font-semibold",
              overallScore > 0.8 ? "text-emerald-400" :
              overallScore > 0.6 ? "text-amber-400" : "text-rose-400"
            )}>
              {unhealthy > 0 ? "Action required" : degraded > 0 ? "Some models need attention" : "All systems healthy"}
            </p>
            <p className="text-xs text-zinc-500 mt-1">
              {mockModels.length} models &bull; {systemComponents.filter((c) => c.status === "healthy").length}/{systemComponents.length} components healthy
            </p>
          </div>
        </div>
      </div>

      {/* Infrastructure */}
      <div>
        <h3 className="text-sm font-semibold text-zinc-400 uppercase tracking-wider mb-3">Infrastructure</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {systemComponents.map((comp) => (
            <div key={comp.name} className={cn("glass rounded-xl p-4 border-l-4", statusBorder(comp.status))}>
              <div className="flex items-center gap-2 mb-2">
                {comp.name === "API" && <Server className="h-4 w-4 text-zinc-400" />}
                {comp.name === "Database" && <Database className="h-4 w-4 text-zinc-400" />}
                {comp.name === "Cache" && <Zap className="h-4 w-4 text-zinc-400" />}
                {comp.name === "Background Jobs" && <Activity className="h-4 w-4 text-zinc-400" />}
                <span className="text-sm font-medium text-white">{comp.name}</span>
              </div>
              <div className="flex items-center gap-2">
                {statusIcon(comp.status)}
                <p className="text-xs text-zinc-500">{comp.message}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Model Health */}
      <div>
        <h3 className="text-sm font-semibold text-zinc-400 uppercase tracking-wider mb-3">Model Health</h3>
        <div className="space-y-3">
          {mockModels.map((model) => (
            <div key={model.modelId}>
              <button
                onClick={() => setExpanded(expanded === model.modelId ? null : model.modelId)}
                className={cn(
                  "w-full glass rounded-xl p-5 text-left transition-all glass-hover border-l-4",
                  statusBorder(model.status)
                )}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    {statusIcon(model.status)}
                    <div>
                      <h4 className="font-medium text-white">{model.modelId}</h4>
                      <div className="flex items-center gap-4 text-xs text-zinc-500 mt-1">
                        <span className="flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {model.latency}ms
                        </span>
                        <span>{(model.errorRate * 100).toFixed(0)}% errors</span>
                        <span>{model.uptime}% uptime</span>
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-2xl font-bold text-white">{(model.score * 100).toFixed(0)}%</div>
                    <p className="text-xs text-zinc-500">Health Score</p>
                  </div>
                </div>
              </button>

              {/* Expanded details */}
              {expanded === model.modelId && (
                <div className="glass rounded-b-xl border-t-0 -mt-1 p-5 grid grid-cols-2 md:grid-cols-3 gap-4">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                      <span className="text-sm font-medium text-white">Accuracy</span>
                    </div>
                    <p className="text-xs text-zinc-500">{(model.score * 100).toFixed(0)}% accuracy</p>
                  </div>
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <Clock className="h-4 w-4 text-emerald-400" />
                      <span className="text-sm font-medium text-white">Latency</span>
                    </div>
                    <p className="text-xs text-zinc-500">P99: {model.latency}ms</p>
                  </div>
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      {model.status === "healthy"
                        ? <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                        : <AlertTriangle className="h-4 w-4 text-amber-400" />
                      }
                      <span className="text-sm font-medium text-white">Drift</span>
                    </div>
                    <p className="text-xs text-zinc-500">
                      {model.status === "healthy" ? "Drift: 0.05" : "Drift: 0.32"}
                    </p>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Summary row */}
      <div className="text-xs text-zinc-500 text-center">
        {mockModels.length} models monitored &mdash;
        <span className="text-emerald-400"> {healthy} healthy</span> &mdash;
        <span className="text-amber-400"> {degraded} degraded</span> &mdash;
        <span className="text-rose-400"> {unhealthy} unhealthy</span>
      </div>
    </div>
  )
}
```

- [ ] **Verify syntax**

Run: `cd frontend && npx tsc --noEmit --pretty 2>&1 | head -30`
Expected: no errors

---

### Task 10: Cleanup old files + verify build

**Files:**
- Remove: `frontend/app/models/page.tsx`
- Remove: `frontend/app/models/new/page.tsx`
- Remove: `frontend/app/drift/page.tsx`
- Remove: `frontend/app/health/page.tsx`

- [ ] **Remove old page files**

```bash
Remove-Item -LiteralPath "frontend/app/models/page.tsx" -ErrorAction Continue
Remove-Item -LiteralPath "frontend/app/models/new/page.tsx" -ErrorAction Continue
Remove-Item -LiteralPath "frontend/app/drift/page.tsx" -ErrorAction Continue
Remove-Item -LiteralPath "frontend/app/health/page.tsx" -ErrorAction Continue
```

- [ ] **Run full build**

```bash
cd frontend; npm run build 2>&1
```

Expected: Build succeeds with 0 errors, all routes resolve correctly

- [ ] **Run lint**

```bash
cd frontend; npm run lint 2>&1
```

Expected: 0 warnings, 0 errors
