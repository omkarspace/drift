'use client'

import React, { useState } from 'react'
import Link from 'next/link'
import {
  Activity,
  ArrowRight,
  Check,
  Copy,
  Cpu,
  GitBranch,
  KeyRound,
  Layers,
  ShieldCheck,
  Sparkles,
  Terminal,
  Zap,
} from 'lucide-react'
import { env } from '@/lib/env'

function CopyButton({ code, label = 'Copy' }: { code: string; label?: string }) {
  const [copied, setCopied] = useState(false)

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(code)
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } catch {
      // Clipboard may be unavailable in non-HTTPS contexts
    }
  }

  return (
    <button
      type="button"
      onClick={handleCopy}
      className="inline-flex items-center gap-1.5 rounded-md border border-white/10 bg-white/[0.04] px-2.5 py-1 font-mono text-[11px] text-zinc-400 transition hover:border-white/20 hover:bg-white/[0.08] hover:text-zinc-100"
      aria-label={label}
    >
      {copied ? (
        <>
          <Check className="h-3 w-3 text-emerald-400" />
          <span className="text-emerald-400">Copied</span>
        </>
      ) : (
        <>
          <Copy className="h-3 w-3" />
          <span>{label}</span>
        </>
      )}
    </button>
  )
}

function TerminalWindow({
  title,
  code,
  note,
}: {
  title: string
  code: string
  note?: string
}) {
  return (
    <div>
      <div className="overflow-hidden rounded-xl border border-white/10 bg-[#0d0d0f] shadow-[0_20px_50px_rgba(0,0,0,0.5)]">
        <div className="flex items-center justify-between border-b border-white/[0.06] bg-white/[0.02] px-4 py-2.5">
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-zinc-700/80" />
            <span className="h-2.5 w-2.5 rounded-full bg-zinc-700/80" />
            <span className="h-2.5 w-2.5 rounded-full bg-zinc-700/80" />
            <span className="ml-2 font-mono text-[11px] text-zinc-500">{title}</span>
          </div>
          <CopyButton code={code} />
        </div>
        <pre className="overflow-x-auto p-5 font-mono text-[13px] leading-relaxed text-zinc-200">
          <code>{code}</code>
        </pre>
      </div>
      {note && <p className="mt-3 text-xs leading-relaxed text-zinc-500">{note}</p>}
    </div>
  )
}

const PREVIEW_TABS = [
  { id: 'drift', label: 'Drift Detection', icon: Activity },
  { id: 'evals', label: 'RAG Evaluation', icon: Sparkles },
  { id: 'pii', label: 'Edge PII Scrub', icon: ShieldCheck },
] as const

const QUICKSTART_TABS = [
  {
    id: 'docker',
    label: 'Docker Compose',
    title: 'bash — self-hosted stack',
    code: `cp .env.example .env
docker compose up -d --build
docker compose exec backend alembic upgrade head`,
    note: 'Starts PostgreSQL 15, Redis 7, FastAPI backend (:8000), Celery worker, and Next.js dashboard (:3000). Zero external SaaS accounts required.',
  },
  {
    id: 'demo',
    label: 'Local Demo',
    title: 'bash — zero dependencies',
    code: `python scripts/demo_e2e.py`,
    note: 'Runs edge PII scrubbing, PSI/KS drift detection, and RAG evaluation directly against the core Python modules.',
  },
  {
    id: 'sdk',
    label: 'Python SDK',
    title: 'python — darpan_sdk',
    code: `from darpan_sdk import DarpanMirror

mirror = DarpanMirror(
    api_url="${env.NEXT_PUBLIC_API_URL}",
    api_key="drp_your_api_key",
    model_id="churn-v1",
)

mirror.log_reflection(
    features={"age": 35, "tenure": 24},
    prediction={"class": "churn", "probability": 0.85},
    actual={"class": "churn"},
)`,
    note: 'Logs predictions to /api/v1 with optional local PII redaction before telemetry leaves your environment.',
  },
  {
    id: 'mcp',
    label: 'MCP Server',
    title: 'bash — model context protocol',
    code: `export DARPAN_API_URL="${env.NEXT_PUBLIC_API_URL}"
export DARPAN_API_KEY="drp_your_api_key"
npx @modelcontextprotocol/inspector python mcp-server/darpan_mcp.py`,
    note: 'Exposes 7 FastMCP tools so AI agents (Claude Desktop, Cursor) can list models, inspect drift reports, and query alerts.',
  },
] as const

const CAPABILITIES = [
  {
    icon: Activity,
    title: 'Statistical Drift Engine',
    description:
      'Population Stability Index (PSI), two-sample Kolmogorov-Smirnov (KS) test, concept drift windowing, and severity alerts.',
    path: 'backend/app/services/drift.py',
    span: 'md:col-span-2',
    badge: 'Core',
  },
  {
    icon: ShieldCheck,
    title: 'Edge PII Scrubbing',
    description:
      'Redacts emails, SSNs, cards, IPs, and secret keys locally before data leaves your app.',
    path: 'sdk/darpan_sdk/pii.py',
    span: 'md:col-span-1',
    badge: 'Local',
  },
  {
    icon: Sparkles,
    title: 'RAG & LLM Evaluation',
    description:
      'Faithfulness, hallucination, relevance, context precision, and recall — persisted in PostgreSQL.',
    path: 'backend/app/services/evaluation.py',
    span: 'md:col-span-1',
    badge: 'Postgres',
  },
  {
    icon: Cpu,
    title: 'Embedding & Anomaly Drift',
    description:
      'SVD-based PCA projection, optional UMAP/t-SNE, MMD/cosine drift, and IQR / Z-score outlier checks.',
    path: 'backend/app/services/embedding_drift.py',
    span: 'md:col-span-2',
    badge: 'ML',
  },
  {
    icon: GitBranch,
    title: 'Prompt Registry',
    description: 'Versioned prompt templates with diffs served from /api/v1/prompts.',
    path: 'backend/app/routers/prompts.py',
    span: 'md:col-span-1',
    badge: 'Versioned',
  },
  {
    icon: KeyRound,
    title: 'Self-Hosted Auth',
    description:
      'Built-in HS256 JWT + bcrypt auth, Redis refresh-token revocation, and scoped API keys.',
    path: 'backend/app/routers/auth.py',
    span: 'md:col-span-1',
    badge: 'Zero SaaS',
  },
  {
    icon: Zap,
    title: 'MCP Agent Tools',
    description:
      '7 FastMCP tools so AI agents inspect model health, fetch reports, and trigger checks.',
    path: 'mcp-server/darpan_mcp.py',
    span: 'md:col-span-1',
    badge: '7 Tools',
  },
]

const ARCHITECTURE = [
  { name: 'backend/', stack: 'FastAPI · SQLAlchemy 2 · Alembic', desc: 'Unified /api/v1 REST API & error envelope' },
  { name: 'frontend/', stack: 'Next.js 14 · TanStack Query · Zustand', desc: 'Observability dashboard & client state' },
  { name: 'worker/', stack: 'Celery · Redis · Evidently', desc: 'Async drift & evaluation background jobs' },
  { name: 'sdk/', stack: 'Python 3.10+ · pyproject.toml', desc: 'Auto-patch hooks, PII scrubber, evaluators' },
  { name: 'mcp-server/', stack: 'FastMCP · httpx', desc: '7 agent-accessible observability tools' },
  { name: 'infra/', stack: 'Docker · K8s · Helm · Prometheus', desc: 'Self-hosted deployment & monitoring stack' },
]

export default function HomePage() {
  const [previewTab, setPreviewTab] = useState<(typeof PREVIEW_TABS)[number]['id']>('drift')
  const [quickstartTab, setQuickstartTab] = useState<(typeof QUICKSTART_TABS)[number]['id']>('docker')
  const currentQuickstart =
    QUICKSTART_TABS.find((t) => t.id === quickstartTab) ?? QUICKSTART_TABS[0]

  return (
    <div className="relative min-h-screen overflow-x-clip bg-[#070709] text-zinc-100">
      {/* Ambient backdrop (subtle Linear/Vercel style grid + radial glow) */}
      <div
        aria-hidden
        className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_80%_50%_at_50%_-15%,rgba(56,189,248,0.14),rgba(99,102,241,0.06)_45%,transparent_75%)]"
      />
      <div
        aria-hidden
        className="pointer-events-none fixed inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.028)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.028)_1px,transparent_1px)] bg-[size:64px_64px] [mask-image:radial-gradient(ellipse_80%_55%_at_50%_0%,#000_55%,transparent_100%)]"
      />

      {/* Header */}
      <header className="sticky top-0 z-50 border-b border-white/[0.06] bg-[#070709]/75 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-white/15 bg-gradient-to-br from-sky-400/20 to-indigo-500/20 shadow-inner">
              <Layers className="h-3.5 w-3.5 text-sky-300" />
            </span>
            <span className="text-sm font-semibold tracking-tight text-white">darpan</span>
            <span className="rounded-full border border-white/10 bg-white/[0.03] px-2 py-0.5 font-mono text-[10px] text-zinc-400">
              MIT
            </span>
          </Link>

          <nav className="hidden items-center gap-7 text-sm text-zinc-400 md:flex">
            <a href="#preview" className="transition hover:text-white">
              Preview
            </a>
            <a href="#capabilities" className="transition hover:text-white">
              Capabilities
            </a>
            <a href="#quickstart" className="transition hover:text-white">
              Quickstart
            </a>
            <a href="#architecture" className="transition hover:text-white">
              Architecture
            </a>
            <a
              href={`${env.NEXT_PUBLIC_API_URL}/docs`}
              target="_blank"
              rel="noreferrer"
              className="transition hover:text-white"
            >
              API Docs
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            <Link
              href="/login"
              className="rounded-lg px-3 py-1.5 text-xs font-medium text-zinc-300 transition hover:bg-white/[0.06] hover:text-white"
            >
              Sign in
            </Link>
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3.5 py-1.5 text-xs font-semibold text-zinc-950 transition hover:bg-zinc-200"
            >
              Dashboard
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </header>

      <main className="relative z-10">
        {/* Hero */}
        <section className="mx-auto max-w-6xl px-6 pb-16 pt-20 text-center sm:pt-28">
          <div className="mx-auto mb-6 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-3.5 py-1 text-xs text-zinc-300 backdrop-blur-sm">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.8)]" />
            <span>Open-source · Self-hosted · MIT License</span>
          </div>

          <h1 className="mx-auto max-w-4xl bg-gradient-to-b from-white via-white to-zinc-400 bg-clip-text text-4xl font-semibold tracking-tight text-transparent sm:text-6xl sm:leading-[1.08]">
            ML drift detection &amp; LLM evaluation you actually own.
          </h1>

          <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-zinc-400 sm:text-lg">
            Monitor statistical data drift, run RAG evaluation suites, version prompts, scrub
            PII at the edge, and give AI agents live model health over MCP — all in one
            self-hosted stack.
          </p>

          <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-2 rounded-lg bg-white px-5 py-2.5 text-sm font-semibold text-zinc-950 shadow-[0_0_30px_rgba(255,255,255,0.12)] transition hover:bg-zinc-200"
            >
              Open Dashboard
              <ArrowRight className="h-4 w-4" />
            </Link>
            <a
              href="#quickstart"
              className="inline-flex items-center gap-2 rounded-lg border border-white/10 bg-white/[0.03] px-5 py-2.5 text-sm font-medium text-zinc-200 transition hover:border-white/20 hover:bg-white/[0.07]"
            >
              <Terminal className="h-4 w-4 text-zinc-400" />
              Run Locally
            </a>
          </div>

          {/* Inline quick copy command */}
          <div className="mx-auto mt-8 flex w-fit max-w-full items-center gap-3 rounded-xl border border-white/10 bg-[#0d0d0f]/90 py-2 pl-4 pr-2 font-mono text-xs text-zinc-300 shadow-lg">
            <span className="text-zinc-500">$</span>
            <span className="truncate">docker compose up -d --build</span>
            <CopyButton code="docker compose up -d --build" />
          </div>
        </section>

        {/* Interactive Console Preview (100% real output from scripts/demo_e2e.py) */}
        <section id="preview" className="mx-auto max-w-5xl px-6 pb-24">
          <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#0b0b0e]/90 shadow-[0_30px_90px_rgba(0,0,0,0.65)] backdrop-blur-xl">
            {/* Top chrome */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.06] bg-white/[0.02] px-4 py-3">
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-zinc-700" />
                <span className="h-2.5 w-2.5 rounded-full bg-zinc-700" />
                <span className="h-2.5 w-2.5 rounded-full bg-zinc-700" />
                <span className="ml-2 font-mono text-[11px] text-zinc-500">
                  output — python scripts/demo_e2e.py
                </span>
              </div>
              <div className="flex items-center gap-1 rounded-lg border border-white/[0.06] bg-black/40 p-1">
                {PREVIEW_TABS.map((tab) => {
                  const Icon = tab.icon
                  const active = previewTab === tab.id
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setPreviewTab(tab.id)}
                      className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1 text-xs font-medium transition ${
                        active
                          ? 'bg-white/10 text-white shadow-sm'
                          : 'text-zinc-500 hover:text-zinc-300'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                      <span className="hidden sm:inline">{tab.label}</span>
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Body */}
            <div className="p-6 sm:p-8">
              {previewTab === 'drift' && (
                <div className="grid gap-4 md:grid-cols-3">
                  <div className="rounded-xl border border-white/[0.07] bg-white/[0.02] p-5">
                    <div className="flex items-center justify-between text-xs text-zinc-500">
                      <span>Stable Batch (age)</span>
                      <span className="rounded-full bg-emerald-500/10 px-2 py-0.5 font-mono text-[10px] text-emerald-400">
                        stable
                      </span>
                    </div>
                    <div className="mt-3 font-mono text-3xl font-semibold text-white">0.0277</div>
                    <div className="mt-1 font-mono text-xs text-zinc-500">PSI · KS = 0.0400</div>
                    <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-zinc-800">
                      <div className="h-full w-[8%] rounded-full bg-emerald-400" />
                    </div>
                  </div>

                  <div className="rounded-xl border border-rose-500/25 bg-rose-500/[0.04] p-5">
                    <div className="flex items-center justify-between text-xs text-zinc-400">
                      <span>Drifted Batch (age)</span>
                      <span className="rounded-full bg-rose-500/15 px-2 py-0.5 font-mono text-[10px] text-rose-400">
                        critical
                      </span>
                    </div>
                    <div className="mt-3 font-mono text-3xl font-semibold text-white">11.9954</div>
                    <div className="mt-1 font-mono text-xs text-rose-300/80">PSI · KS = 1.0000</div>
                    <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-zinc-800">
                      <div className="h-full w-full rounded-full bg-gradient-to-r from-amber-400 to-rose-500" />
                    </div>
                  </div>

                  <div className="rounded-xl border border-white/[0.07] bg-white/[0.02] p-5">
                    <div className="text-xs text-zinc-500">Generated Alert</div>
                    <p className="mt-3 font-mono text-xs leading-relaxed text-zinc-300">
                      [CRITICAL] Drift detected for model &apos;churn-v1&apos;. Current drift
                      score: 11.9954 (threshold: 0.2000).
                    </p>
                    <p className="mt-4 font-mono text-[10px] text-zinc-600">
                      AlertService.determine_severity()
                    </p>
                  </div>
                </div>
              )}

              {previewTab === 'evals' && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-400">
                    <span className="font-mono">suite: darpan-demo-rag-suite</span>
                    <span className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-0.5 font-mono text-zinc-300">
                      Pass rate: 1/2 (50%)
                    </span>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    {[
                      { label: 'faithfulness', value: 0.7, bar: '70%', color: 'bg-sky-400' },
                      { label: 'relevance', value: 0.4166, bar: '42%', color: 'bg-amber-400' },
                      { label: 'context_precision', value: 1.0, bar: '100%', color: 'bg-emerald-400' },
                      { label: 'context_recall', value: 0.7889, bar: '79%', color: 'bg-indigo-400' },
                    ].map((m) => (
                      <div
                        key={m.label}
                        className="rounded-xl border border-white/[0.07] bg-white/[0.02] p-4"
                      >
                        <div className="font-mono text-[11px] text-zinc-500">{m.label}</div>
                        <div className="mt-2 font-mono text-2xl font-semibold text-white">
                          {m.value.toFixed(4)}
                        </div>
                        <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-zinc-800">
                          <div
                            className={`h-full rounded-full ${m.color}`}
                            style={{ width: m.bar }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {previewTab === 'pii' && (
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="rounded-xl border border-white/[0.07] bg-black/40 p-5 font-mono text-xs">
                    <div className="mb-3 text-[10px] uppercase tracking-wider text-zinc-500">
                      Before (Client Runtime)
                    </div>
                    <pre className="overflow-x-auto leading-relaxed text-zinc-400">
                      {`{
  "user_email": "alice@example.com",
  "ssn": "123-45-6789",
  "age": 34,
  "monthly_spend": 149.5
}`}
                    </pre>
                  </div>
                  <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/[0.03] p-5 font-mono text-xs">
                    <div className="mb-3 text-[10px] uppercase tracking-wider text-emerald-400">
                      After (Sent to /api/v1)
                    </div>
                    <pre className="overflow-x-auto leading-relaxed text-emerald-200/90">
                      {`{
  "user_email": "[REDACTED]",
  "ssn": "[REDACTED]",
  "age": 34,
  "monthly_spend": 149.5
}`}
                    </pre>
                  </div>
                </div>
              )}
            </div>
          </div>
          <p className="mt-3 text-center font-mono text-[11px] text-zinc-600">
            Actual output from running python scripts/demo_e2e.py in this repository.
          </p>
        </section>

        {/* Capabilities Bento Grid */}
        <section id="capabilities" className="mx-auto max-w-6xl px-6 py-20">
          <div className="mb-12 max-w-xl">
            <p className="font-mono text-xs uppercase tracking-wider text-sky-400">Capabilities</p>
            <h2 className="mt-2 text-3xl font-semibold tracking-tight text-white">
              Everything implemented in the repo
            </h2>
            <p className="mt-2 text-sm text-zinc-400">
              No roadmap vaporware — every card maps directly to source modules you can inspect.
            </p>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            {CAPABILITIES.map((cap) => {
              const Icon = cap.icon
              return (
                <div
                  key={cap.title}
                  className={`group relative overflow-hidden rounded-2xl border border-white/[0.08] bg-white/[0.02] p-6 transition hover:border-white/20 hover:bg-white/[0.04] ${cap.span}`}
                >
                  <div className="flex items-center justify-between">
                    <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 bg-white/[0.04] text-sky-300 transition group-hover:border-sky-400/30">
                      <Icon className="h-4 w-4" />
                    </span>
                    <span className="rounded-full border border-white/[0.08] bg-white/[0.03] px-2.5 py-0.5 font-mono text-[10px] text-zinc-400">
                      {cap.badge}
                    </span>
                  </div>
                  <h3 className="mt-5 text-base font-semibold text-white">{cap.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-zinc-400">{cap.description}</p>
                  <p className="mt-4 font-mono text-[11px] text-zinc-600">{cap.path}</p>
                </div>
              )
            })}
          </div>
        </section>

        {/* Quickstart */}
        <section id="quickstart" className="mx-auto max-w-4xl px-6 py-20">
          <div className="mb-8 text-center">
            <p className="font-mono text-xs uppercase tracking-wider text-sky-400">Quickstart</p>
            <h2 className="mt-2 text-3xl font-semibold tracking-tight text-white">
              Up and running in minutes
            </h2>
          </div>

          <div className="mb-4 flex flex-wrap justify-center gap-2">
            {QUICKSTART_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setQuickstartTab(tab.id)}
                className={`rounded-lg px-3.5 py-1.5 font-mono text-xs transition ${
                  quickstartTab === tab.id
                    ? 'border border-white/15 bg-white/10 text-white'
                    : 'border border-transparent text-zinc-500 hover:bg-white/[0.04] hover:text-zinc-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <TerminalWindow
            title={currentQuickstart.title}
            code={currentQuickstart.code}
            note={currentQuickstart.note}
          />
        </section>

        {/* Architecture */}
        <section id="architecture" className="mx-auto max-w-6xl px-6 py-20">
          <div className="mb-10 max-w-xl">
            <p className="font-mono text-xs uppercase tracking-wider text-sky-400">Architecture</p>
            <h2 className="mt-2 text-3xl font-semibold tracking-tight text-white">
              Clean, modular repository layout
            </h2>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {ARCHITECTURE.map((row) => (
              <div
                key={row.name}
                className="rounded-xl border border-white/[0.07] bg-white/[0.02] p-5 transition hover:border-white/15"
              >
                <div className="font-mono text-sm font-semibold text-white">{row.name}</div>
                <div className="mt-1 font-mono text-[11px] text-sky-300/80">{row.stack}</div>
                <p className="mt-2 text-xs leading-relaxed text-zinc-400">{row.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Final Open-Source CTA */}
        <section className="mx-auto max-w-4xl px-6 pb-24 pt-8">
          <div className="rounded-2xl border border-white/10 bg-gradient-to-b from-white/[0.05] to-transparent p-10 text-center">
            <h2 className="text-2xl font-semibold tracking-tight text-white sm:text-3xl">
              Open source, self-hosted, zero lock-in.
            </h2>
            <p className="mx-auto mt-3 max-w-lg text-sm text-zinc-400">
              Run the full stack locally with Docker Compose, inspect the OpenAPI docs, or run
              the math invariant suite without external credentials.
            </p>
            <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-2 rounded-lg bg-white px-5 py-2.5 text-sm font-semibold text-zinc-950 transition hover:bg-zinc-200"
              >
                Open Dashboard
                <ArrowRight className="h-4 w-4" />
              </Link>
              <a
                href={`${env.NEXT_PUBLIC_API_URL}/docs`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-lg border border-white/10 bg-white/[0.03] px-5 py-2.5 text-sm font-medium text-zinc-200 transition hover:border-white/20 hover:bg-white/[0.07]"
              >
                OpenAPI Docs
              </a>
            </div>
          </div>
        </section>
      </main>

      <footer className="relative z-10 border-t border-white/[0.06]">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-4 px-6 py-8 text-xs text-zinc-500 sm:flex-row sm:items-center">
          <div className="flex items-center gap-2.5 font-mono">
            <span className="font-semibold text-zinc-300">darpan</span>
            <span>·</span>
            <span>MIT License</span>
            <span>·</span>
            <span>self-hosted</span>
          </div>
          <div className="flex items-center gap-6">
            <Link href="/dashboard" className="transition hover:text-zinc-200">
              Dashboard
            </Link>
            <Link href="/login" className="transition hover:text-zinc-200">
              Sign in
            </Link>
            <a
              href={`${env.NEXT_PUBLIC_API_URL}/docs`}
              target="_blank"
              rel="noreferrer"
              className="transition hover:text-zinc-200"
            >
              API Docs
            </a>
          </div>
        </div>
      </footer>
    </div>
  )
}
