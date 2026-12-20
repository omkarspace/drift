'use client'

import React, { useState } from 'react'
import Link from 'next/link'
import { useTheme } from 'next-themes'
import {
  Activity,
  ArrowRight,
  Check,
  Copy,
  Cpu,
  GitBranch,
  KeyRound,
  Layers,
  Moon,
  ShieldCheck,
  Sparkles,
  Sun,
  Terminal,
  Zap,
} from 'lucide-react'
import { env } from '@/lib/env'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'

function CopyButton({ code, label = 'Copy' }: { code: string; label?: string }) {
  const [copied, setCopied] = useState(false)

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(code)
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } catch {
      // Clipboard API unavailable
    }
  }

  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      onClick={handleCopy}
      className="h-7 gap-1.5 rounded-full px-3 font-mono text-[11px]"
      aria-label={label}
    >
      {copied ? (
        <>
          <Check className="h-3 w-3 text-chart-1" />
          <span>Copied</span>
        </>
      ) : (
        <>
          <Copy className="h-3 w-3" />
          <span>{label}</span>
        </>
      )}
    </Button>
  )
}

function ThemeToggleButton() {
  const { resolvedTheme, setTheme } = useTheme()
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}
      aria-label="Toggle theme"
      className="h-8 w-8 rounded-full"
    >
      <Sun className="h-4 w-4 rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
      <Moon className="absolute h-4 w-4 rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
    </Button>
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
  { name: 'frontend/', stack: 'Next.js 14 · shadcn/ui · TanStack Query', desc: 'Observability dashboard & client state' },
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
    <div className="min-h-screen bg-background text-foreground">
      {/* Header */}
      <header className="sticky top-0 z-50 border-b border-border bg-background/85 backdrop-blur-lg">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm">
              <Layers className="h-4 w-4" />
            </span>
            <span className="text-sm font-semibold tracking-tight">darpan</span>
            <Badge variant="secondary" className="font-mono text-[10px]">
              MIT
            </Badge>
          </Link>

          <nav className="hidden items-center gap-6 text-sm text-muted-foreground md:flex">
            <a href="#preview" className="transition hover:text-foreground">
              Preview
            </a>
            <a href="#capabilities" className="transition hover:text-foreground">
              Capabilities
            </a>
            <a href="#quickstart" className="transition hover:text-foreground">
              Quickstart
            </a>
            <a href="#architecture" className="transition hover:text-foreground">
              Architecture
            </a>
            <a
              href={`${env.NEXT_PUBLIC_API_URL}/docs`}
              target="_blank"
              rel="noreferrer"
              className="transition hover:text-foreground"
            >
              API Docs
            </a>
          </nav>

          <div className="flex items-center gap-2">
            <ThemeToggleButton />
            <Button asChild variant="ghost" size="sm" className="rounded-full">
              <Link href="/login">Sign in</Link>
            </Button>
            <Button asChild size="sm" className="gap-1.5 rounded-full">
              <Link href="/dashboard">
                Dashboard
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
          </div>
        </div>
      </header>

      <main>
        {/* Hero */}
        <section className="mx-auto max-w-5xl px-6 pb-16 pt-20 text-center sm:pt-24">
          <Badge variant="outline" className="mb-6 gap-2 rounded-full px-3.5 py-1 text-xs font-normal">
            <span className="h-1.5 w-1.5 rounded-full bg-primary" />
            Open-source · Self-hosted · MIT License
          </Badge>

          <h1 className="mx-auto max-w-4xl text-4xl font-semibold tracking-tight sm:text-6xl sm:leading-[1.08]">
            ML drift detection &amp; LLM evaluation you{' '}
            <span className="font-serif italic font-normal text-muted-foreground">actually</span>{' '}
            own.
          </h1>

          <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
            Monitor statistical data drift, run RAG evaluation suites, version prompts, scrub PII
            at the edge, and give AI agents live model health over MCP — all in one self-hosted
            stack.
          </p>

          <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
            <Button asChild size="lg" className="gap-2 rounded-full px-6">
              <Link href="/dashboard">
                Open Dashboard
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
            <Button asChild variant="outline" size="lg" className="gap-2 rounded-full px-6">
              <a href="#quickstart">
                <Terminal className="h-4 w-4" />
                Run Locally
              </a>
            </Button>
          </div>

          <Card className="mx-auto mt-8 flex w-fit max-w-full flex-row items-center gap-3 rounded-full py-2 pl-5 pr-2 shadow-sm">
            <span className="font-mono text-xs text-muted-foreground">$</span>
            <code className="truncate font-mono text-xs">docker compose up -d --build</code>
            <CopyButton code="docker compose up -d --build" />
          </Card>
        </section>

        {/* Interactive Console Preview */}
        <section id="preview" className="mx-auto max-w-5xl px-6 pb-20">
          <Card className="overflow-hidden shadow-md">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-muted/40 px-5 py-3">
              <span className="font-mono text-xs text-muted-foreground">
                output — python scripts/demo_e2e.py
              </span>
              <div className="flex items-center gap-1 rounded-full border border-border bg-background p-1">
                {PREVIEW_TABS.map((tab) => {
                  const Icon = tab.icon
                  const active = previewTab === tab.id
                  return (
                    <Button
                      key={tab.id}
                      type="button"
                      size="sm"
                      variant={active ? 'default' : 'ghost'}
                      onClick={() => setPreviewTab(tab.id)}
                      className="h-7 gap-1.5 rounded-full px-3 text-xs"
                    >
                      <Icon className="h-3.5 w-3.5" />
                      <span className="hidden sm:inline">{tab.label}</span>
                    </Button>
                  )
                })}
              </div>
            </div>

            <CardContent className="p-6 sm:p-8">
              {previewTab === 'drift' && (
                <div className="grid gap-4 md:grid-cols-3">
                  <Card className="bg-background shadow-none">
                    <CardHeader className="pb-2">
                      <div className="flex items-center justify-between">
                        <CardDescription>Stable Batch (age)</CardDescription>
                        <Badge variant="secondary" className="font-mono text-[10px]">
                          stable
                        </Badge>
                      </div>
                      <CardTitle className="font-mono text-3xl tabular-nums">0.0277</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="font-mono text-xs text-muted-foreground">PSI · KS = 0.0400</p>
                      <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-muted">
                        <div className="h-full w-[10%] rounded-full bg-chart-1" />
                      </div>
                    </CardContent>
                  </Card>

                  <Card className="border-destructive/40 bg-destructive/5 shadow-none">
                    <CardHeader className="pb-2">
                      <div className="flex items-center justify-between">
                        <CardDescription>Drifted Batch (age)</CardDescription>
                        <Badge variant="destructive" className="font-mono text-[10px]">
                          critical
                        </Badge>
                      </div>
                      <CardTitle className="font-mono text-3xl tabular-nums">11.9954</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="font-mono text-xs text-muted-foreground">PSI · KS = 1.0000</p>
                      <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-muted">
                        <div className="h-full w-full rounded-full bg-destructive" />
                      </div>
                    </CardContent>
                  </Card>

                  <Card className="bg-background shadow-none">
                    <CardHeader className="pb-2">
                      <CardDescription>Generated Alert</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <p className="font-mono text-xs leading-relaxed text-foreground">
                        [CRITICAL] Drift detected for model &apos;churn-v1&apos;. Current drift
                        score: 11.9954 (threshold: 0.2000).
                      </p>
                      <p className="mt-4 font-mono text-[10px] text-muted-foreground">
                        AlertService.determine_severity()
                      </p>
                    </CardContent>
                  </Card>
                </div>
              )}

              {previewTab === 'evals' && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-xs text-muted-foreground">
                      suite: darpan-demo-rag-suite
                    </span>
                    <Badge variant="secondary" className="font-mono">
                      Pass rate: 1/2 (50%)
                    </Badge>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    {[
                      { label: 'faithfulness', value: 0.7, bar: '70%', cls: 'bg-chart-1' },
                      { label: 'relevance', value: 0.4166, bar: '42%', cls: 'bg-chart-3' },
                      { label: 'context_precision', value: 1.0, bar: '100%', cls: 'bg-chart-2' },
                      { label: 'context_recall', value: 0.7889, bar: '79%', cls: 'bg-chart-4' },
                    ].map((m) => (
                      <Card key={m.label} className="bg-background shadow-none">
                        <CardHeader className="pb-2">
                          <CardDescription className="font-mono text-[11px]">
                            {m.label}
                          </CardDescription>
                          <CardTitle className="font-mono text-2xl tabular-nums">
                            {m.value.toFixed(4)}
                          </CardTitle>
                        </CardHeader>
                        <CardContent>
                          <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                            <div
                              className={`h-full rounded-full ${m.cls}`}
                              style={{ width: m.bar }}
                            />
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                </div>
              )}

              {previewTab === 'pii' && (
                <div className="grid gap-4 md:grid-cols-2">
                  <Card className="bg-background shadow-none">
                    <CardHeader className="pb-2">
                      <CardDescription className="font-mono text-[10px] uppercase tracking-wider">
                        Before (Client Runtime)
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <pre className="overflow-x-auto font-mono text-xs leading-relaxed text-muted-foreground">
                        {`{
  "user_email": "alice@example.com",
  "ssn": "123-45-6789",
  "age": 34,
  "monthly_spend": 149.5
}`}
                      </pre>
                    </CardContent>
                  </Card>

                  <Card className="border-primary/40 bg-primary/5 shadow-none">
                    <CardHeader className="pb-2">
                      <CardDescription className="font-mono text-[10px] uppercase tracking-wider text-foreground">
                        After (Sent to /api/v1)
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <pre className="overflow-x-auto font-mono text-xs leading-relaxed text-foreground">
                        {`{
  "user_email": "[REDACTED]",
  "ssn": "[REDACTED]",
  "age": 34,
  "monthly_spend": 149.5
}`}
                      </pre>
                    </CardContent>
                  </Card>
                </div>
              )}
            </CardContent>
          </Card>
          <p className="mt-3 text-center font-mono text-[11px] text-muted-foreground">
            Actual output from running python scripts/demo_e2e.py in this repository.
          </p>
        </section>

        {/* Capabilities Bento Grid */}
        <section id="capabilities" className="mx-auto max-w-6xl px-6 py-16">
          <div className="mb-10 max-w-xl">
            <Badge variant="secondary" className="mb-3 font-mono text-[10px] uppercase">
              Capabilities
            </Badge>
            <h2 className="text-3xl font-semibold tracking-tight">
              Everything implemented in the repo
            </h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Every card maps directly to source modules you can inspect right now.
            </p>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            {CAPABILITIES.map((cap) => {
              const Icon = cap.icon
              return (
                <Card key={cap.title} className={`shadow-sm transition hover:shadow-md ${cap.span}`}>
                  <CardHeader>
                    <div className="mb-3 flex items-center justify-between">
                      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-secondary text-foreground">
                        <Icon className="h-4 w-4" />
                      </span>
                      <Badge variant="outline" className="font-mono text-[10px]">
                        {cap.badge}
                      </Badge>
                    </div>
                    <CardTitle className="text-base">{cap.title}</CardTitle>
                    <CardDescription className="text-sm leading-relaxed">
                      {cap.description}
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <code className="font-mono text-[11px] text-muted-foreground">{cap.path}</code>
                  </CardContent>
                </Card>
              )
            })}
          </div>
        </section>

        {/* Quickstart */}
        <section id="quickstart" className="mx-auto max-w-4xl px-6 py-16">
          <div className="mb-8 text-center">
            <Badge variant="secondary" className="mb-3 font-mono text-[10px] uppercase">
              Quickstart
            </Badge>
            <h2 className="text-3xl font-semibold tracking-tight">Up and running in minutes</h2>
          </div>

          <div className="mb-4 flex flex-wrap justify-center gap-2">
            {QUICKSTART_TABS.map((tab) => (
              <Button
                key={tab.id}
                type="button"
                size="sm"
                variant={quickstartTab === tab.id ? 'default' : 'outline'}
                onClick={() => setQuickstartTab(tab.id)}
                className="rounded-full font-mono text-xs"
              >
                {tab.label}
              </Button>
            ))}
          </div>

          <Card className="overflow-hidden shadow-md">
            <div className="flex items-center justify-between border-b border-border bg-muted/40 px-5 py-2.5">
              <span className="font-mono text-[11px] text-muted-foreground">
                {currentQuickstart.title}
              </span>
              <CopyButton code={currentQuickstart.code} />
            </div>
            <CardContent className="p-0">
              <pre className="overflow-x-auto p-5 font-mono text-[13px] leading-relaxed">
                <code>{currentQuickstart.code}</code>
              </pre>
            </CardContent>
          </Card>
          <p className="mt-3 text-center text-xs text-muted-foreground">
            {currentQuickstart.note}
          </p>
        </section>

        {/* Architecture */}
        <section id="architecture" className="mx-auto max-w-6xl px-6 py-16">
          <div className="mb-10 max-w-xl">
            <Badge variant="secondary" className="mb-3 font-mono text-[10px] uppercase">
              Architecture
            </Badge>
            <h2 className="text-3xl font-semibold tracking-tight">
              Clean, modular repository layout
            </h2>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {ARCHITECTURE.map((row) => (
              <Card key={row.name} className="shadow-sm">
                <CardHeader className="pb-2">
                  <CardTitle className="font-mono text-sm">{row.name}</CardTitle>
                  <CardDescription className="font-mono text-[11px]">{row.stack}</CardDescription>
                </CardHeader>
                <CardContent>
                  <p className="text-xs leading-relaxed text-muted-foreground">{row.desc}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>

        {/* CTA */}
        <section className="mx-auto max-w-4xl px-6 pb-20 pt-8">
          <Card className="bg-muted/30 p-8 text-center shadow-sm sm:p-12">
            <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">
              Open source, self-hosted, zero lock-in.
            </h2>
            <p className="mx-auto mt-3 max-w-lg text-sm text-muted-foreground">
              Run the full stack locally with Docker Compose, inspect the OpenAPI docs, or run the
              math invariant suite without external credentials.
            </p>
            <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
              <Button asChild size="lg" className="gap-2 rounded-full px-6">
                <Link href="/dashboard">
                  Open Dashboard
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              <Button asChild variant="outline" size="lg" className="rounded-full px-6">
                <a href={`${env.NEXT_PUBLIC_API_URL}/docs`} target="_blank" rel="noreferrer">
                  OpenAPI Docs
                </a>
              </Button>
            </div>
          </Card>
        </section>
      </main>

      <Separator />
      <footer className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-4 px-6 py-8 text-xs text-muted-foreground sm:flex-row sm:items-center">
        <div className="flex items-center gap-2 font-mono">
          <span className="font-semibold text-foreground">darpan</span>
          <span>·</span>
          <span>MIT License</span>
          <span>·</span>
          <span>self-hosted</span>
        </div>
        <div className="flex items-center gap-6">
          <Link href="/dashboard" className="transition hover:text-foreground">
            Dashboard
          </Link>
          <Link href="/login" className="transition hover:text-foreground">
            Sign in
          </Link>
          <a
            href={`${env.NEXT_PUBLIC_API_URL}/docs`}
            target="_blank"
            rel="noreferrer"
            className="transition hover:text-foreground"
          >
            API Docs
          </a>
        </div>
      </footer>
    </div>
  )
}
