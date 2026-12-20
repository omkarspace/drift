'use client'

import React, { useMemo, useState } from 'react'
import Link from 'next/link'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import {
  Bar,
  BarChart,
  CartesianGrid,
  ReferenceLine,
  XAxis,
  YAxis,
} from 'recharts'
import {
  ArrowUpRight,
  BellRing,
  CheckCircle2,
  ExternalLink,
  FileCode2,
  FlaskConical,
  Gauge,
  GitCompareArrows,
  Play,
  RefreshCw,
  Send,
  ShieldAlert,
  TrendingUp,
} from 'lucide-react'
import { apiClient, ApiClientError } from '@/lib/api-client'
import { env } from '@/lib/env'
import { useUIStore, type TimeRange } from '@/stores/ui-store'
import { useAuthStore } from '@/stores/auth-store'
import { useEvalRunsQuery, useRunEvaluationMutation } from '@/features/evals/hooks'
import { usePromptsQuery } from '@/features/prompts/hooks'
import { useAlertsQuery } from '@/features/alerts/hooks'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from '@/components/ui/chart'
import { Separator } from '@/components/ui/separator'
import { Skeleton } from '@/components/ui/skeleton'

const TIME_RANGES: TimeRange[] = ['1h', '24h', '7d', '30d']

const evalChartConfig = {
  faithfulness: { label: 'Faithfulness', color: 'var(--chart-1)' },
  relevance: { label: 'Relevance', color: 'var(--chart-2)' },
  context_recall: { label: 'Context Recall', color: 'var(--chart-3)' },
} satisfies ChartConfig

const driftChartConfig = {
  psi: { label: 'PSI Score', color: 'var(--chart-4)' },
} satisfies ChartConfig

// Reference output from `python scripts/demo_e2e.py` (age feature comparison)
const DRIFT_BASELINE_DATA = [
  { batch: 'Baseline', psi: 0.0 },
  { batch: 'Stable Batch', psi: 0.0277 },
  { batch: 'Moderate Demo', psi: 0.145 },
  { batch: 'Alert Limit', psi: 0.2 },
  { batch: 'Drifted (x1)', psi: 0.62 },
]

interface HealthResult {
  status: string
  version: string
  latencyMs: number
}

interface PersistedEvalRun {
  id?: string
  runId?: string
  suite_name?: string
  suiteName?: string
  total_cases?: number
  totalExamples?: number
  summary_scores?: Record<string, number>
  summary?: Record<string, number>
  created_at?: string
  timestamp?: string
}

export default function DashboardPage() {
  const queryClient = useQueryClient()
  const { timeRange, setTimeRange, activeWorkspaceId } = useUIStore()
  const { isAuthenticated } = useAuthStore()

  const [ingestStatus, setIngestStatus] = useState<{
    type: 'idle' | 'loading' | 'ok' | 'error'
    message?: string
  }>({ type: 'idle' })

  const healthQuery = useQuery<HealthResult>({
    queryKey: ['system', 'health'],
    queryFn: async () => {
      const t0 = performance.now()
      const data = await apiClient.get<{ status: string; version: string }>('/health', {
        skipAuth: true,
      })
      return { ...data, latencyMs: Math.round(performance.now() - t0) }
    },
    refetchInterval: 30_000,
  })

  const evalRunsQuery = useEvalRunsQuery()
  const promptsQuery = usePromptsQuery()
  const alertsQuery = useAlertsQuery()
  const runEvalMutation = useRunEvaluationMutation()

  const evalRuns = useMemo(
    () =>
      (Array.isArray(evalRunsQuery.data)
        ? evalRunsQuery.data
        : []) as unknown as PersistedEvalRun[],
    [evalRunsQuery.data]
  )
  const promptCount = Array.isArray(promptsQuery.data) ? promptsQuery.data.length : 0
  const alertCount = Array.isArray(alertsQuery.data) ? alertsQuery.data.length : 0

  const evalChartData = useMemo(() => {
    if (evalRuns.length === 0) {
      return [
        {
          suite: 'demo-suite',
          faithfulness: 0.7,
          relevance: 0.4166,
          context_recall: 0.7889,
        },
      ]
    }
    return evalRuns
      .slice(0, 6)
      .reverse()
      .map((run, idx) => {
        const scores = run.summary_scores ?? run.summary ?? {}
        const rawName = run.suite_name ?? run.suiteName ?? `run-${idx + 1}`
        return {
          suite: rawName.length > 14 ? `${rawName.slice(0, 12)}…` : rawName,
          faithfulness: Number(scores.faithfulness ?? 0),
          relevance: Number(scores.relevance ?? 0),
          context_recall: Number(scores.context_recall ?? 0),
        }
      })
  }, [evalRuns])

  async function handleRunSampleEval() {
    await runEvalMutation.mutateAsync({
      suite_name: 'dashboard-quick-check',
      evaluators: ['faithfulness', 'relevance', 'context_recall'],
      cases: [
        {
          input: 'How does Darpan detect feature drift?',
          output:
            'Darpan detects feature drift using Population Stability Index (PSI) and the two-sample Kolmogorov-Smirnov test.',
          expected_context: [
            'Darpan detects data drift using Population Stability Index (PSI) and the two-sample Kolmogorov-Smirnov test.',
          ],
        },
      ],
      threshold: 0.5,
    } as never)
  }

  async function handleSendTestBatch() {
    setIngestStatus({ type: 'loading' })
    try {
      const res = await apiClient.post<{
        batch_id: string
        accepted: number
        dispatch_mode: string
      }>('/api/v1/ingest/batch', {
        events: [
          {
            model_id: 'churn-v1',
            features: { age: 36, monthly_spend: 129.0, tenure_months: 18 },
            prediction: { class: 'retained', probability: 0.91 },
            latency_ms: 19.4,
          },
        ],
      })
      setIngestStatus({
        type: 'ok',
        message: `202 Accepted · ${res.batch_id} (${res.dispatch_mode})`,
      })
    } catch (err) {
      const msg =
        err instanceof ApiClientError
          ? `${err.status}: ${err.message}`
          : 'Sign in first to test authenticated ingestion.'
      setIngestStatus({ type: 'error', message: msg })
    }
  }

  const apiHealthy = healthQuery.data?.status === 'healthy'

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-semibold tracking-tight">Overview</h1>
            <Badge
              variant={apiHealthy ? 'secondary' : healthQuery.isLoading ? 'outline' : 'destructive'}
              className="gap-1.5 font-mono text-[11px]"
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  apiHealthy
                    ? 'bg-chart-1'
                    : healthQuery.isLoading
                    ? 'bg-muted-foreground'
                    : 'bg-destructive-foreground'
                }`}
              />
              {apiHealthy
                ? `API ${healthQuery.data?.latencyMs}ms`
                : healthQuery.isLoading
                ? 'Checking API...'
                : 'API Offline'}
            </Badge>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            Workspace <code className="font-mono">{activeWorkspaceId}</code> · Live telemetry from{' '}
            <code className="font-mono">{env.NEXT_PUBLIC_API_URL}</code>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center rounded-full border border-border bg-card p-1">
            {TIME_RANGES.map((range) => (
              <Button
                key={range}
                type="button"
                size="sm"
                variant={timeRange === range ? 'default' : 'ghost'}
                onClick={() => setTimeRange(range)}
                className="h-7 rounded-full px-3 font-mono text-[11px]"
              >
                {range}
              </Button>
            ))}
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => queryClient.invalidateQueries()}
            className="gap-1.5 rounded-full"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh
          </Button>

          <Button asChild variant="outline" size="sm" className="gap-1.5 rounded-full">
            <a href={`${env.NEXT_PUBLIC_API_URL}/docs`} target="_blank" rel="noreferrer">
              OpenAPI
              <ExternalLink className="h-3 w-3" />
            </a>
          </Button>
        </div>
      </div>

      <Separator />

      {!isAuthenticated && (
        <Card className="border-primary/40 bg-primary/5 shadow-none">
          <CardContent className="flex flex-wrap items-center justify-between gap-3 py-3.5 text-xs">
            <span>
              You are viewing an unauthenticated session. Sign in to load protected evaluations,
              prompts, and alerts.
            </span>
            <Button asChild size="sm" className="h-7 gap-1 rounded-full">
              <Link href="/login">
                Sign in
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
          </CardContent>
        </Card>
      )}

      {/* KPI Row */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardDescription>Backend Health</CardDescription>
            {apiHealthy ? (
              <CheckCircle2 className="h-4 w-4 text-chart-1" />
            ) : (
              <ShieldAlert className="h-4 w-4 text-destructive" />
            )}
          </CardHeader>
          <CardContent>
            {healthQuery.isLoading ? (
              <Skeleton className="h-8 w-24" />
            ) : (
              <div className="font-mono text-2xl font-semibold tabular-nums">
                {apiHealthy ? 'Healthy' : 'Down'}
              </div>
            )}
            <p className="mt-1 font-mono text-[11px] text-muted-foreground">
              {healthQuery.data
                ? `v${healthQuery.data.version} · ${healthQuery.data.latencyMs} ms`
                : 'Waiting for /health'}
            </p>
          </CardContent>
        </Card>

        <Link href="/eval" className="block">
          <Card className="h-full shadow-sm transition hover:shadow-md">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardDescription>Persisted Eval Runs</CardDescription>
              <FlaskConical className="h-4 w-4 text-chart-2" />
            </CardHeader>
            <CardContent>
              {evalRunsQuery.isLoading ? (
                <Skeleton className="h-8 w-16" />
              ) : (
                <div className="font-mono text-2xl font-semibold tabular-nums">
                  {evalRuns.length}
                </div>
              )}
              <p className="mt-1 font-mono text-[11px] text-muted-foreground">
                GET /api/v1/evaluation/runs
              </p>
            </CardContent>
          </Card>
        </Link>

        <Link href="/prompts" className="block">
          <Card className="h-full shadow-sm transition hover:shadow-md">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardDescription>Prompt Templates</CardDescription>
              <FileCode2 className="h-4 w-4 text-chart-4" />
            </CardHeader>
            <CardContent>
              {promptsQuery.isLoading ? (
                <Skeleton className="h-8 w-16" />
              ) : (
                <div className="font-mono text-2xl font-semibold tabular-nums">
                  {promptCount}
                </div>
              )}
              <p className="mt-1 font-mono text-[11px] text-muted-foreground">
                GET /api/v1/prompts
              </p>
            </CardContent>
          </Card>
        </Link>

        <Link href="/alerts/rules" className="block">
          <Card className="h-full shadow-sm transition hover:shadow-md">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardDescription>Active Alerts</CardDescription>
              <BellRing className="h-4 w-4 text-chart-3" />
            </CardHeader>
            <CardContent>
              {alertsQuery.isLoading ? (
                <Skeleton className="h-8 w-16" />
              ) : (
                <div className="font-mono text-2xl font-semibold tabular-nums">
                  {alertCount}
                </div>
              )}
              <p className="mt-1 font-mono text-[11px] text-muted-foreground">
                GET /api/v1/alerts
              </p>
            </CardContent>
          </Card>
        </Link>
      </div>

      {/* shadcn Charts Row */}
      <div className="grid gap-5 lg:grid-cols-2">
        <Card className="shadow-sm">
          <CardHeader className="flex flex-row items-start justify-between gap-2 pb-2">
            <div>
              <CardTitle className="flex items-center gap-2 text-base">
                <TrendingUp className="h-4 w-4 text-chart-1" />
                Evaluation Scores
              </CardTitle>
              <CardDescription>
                {evalRuns.length > 0
                  ? 'Live persisted RAG evaluation metrics'
                  : 'Baseline preview from scripts/demo_e2e.py'}
              </CardDescription>
            </div>
            <Badge variant="outline" className="font-mono text-[10px]">
              {evalRuns.length > 0 ? 'Live' : 'Demo'}
            </Badge>
          </CardHeader>
          <CardContent className="pt-2">
            <ChartContainer config={evalChartConfig} className="h-[240px] w-full">
              <BarChart data={evalChartData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid vertical={false} strokeDasharray="3 3" />
                <XAxis dataKey="suite" tickLine={false} axisLine={false} />
                <YAxis domain={[0, 1]} tickLine={false} axisLine={false} />
                <ChartTooltip content={<ChartTooltipContent />} />
                <Bar dataKey="faithfulness" fill="var(--color-faithfulness)" radius={[6, 6, 0, 0]} />
                <Bar dataKey="relevance" fill="var(--color-relevance)" radius={[6, 6, 0, 0]} />
                <Bar
                  dataKey="context_recall"
                  fill="var(--color-context_recall)"
                  radius={[6, 6, 0, 0]}
                />
              </BarChart>
            </ChartContainer>
          </CardContent>
        </Card>

        <Card className="shadow-sm">
          <CardHeader className="flex flex-row items-start justify-between gap-2 pb-2">
            <div>
              <CardTitle className="flex items-center gap-2 text-base">
                <Gauge className="h-4 w-4 text-chart-4" />
                PSI Drift Threshold
              </CardTitle>
              <CardDescription>
                Feature drift score against standard 0.20 alert limit
              </CardDescription>
            </div>
            <Badge variant="secondary" className="font-mono text-[10px]">
              limit: 0.20
            </Badge>
          </CardHeader>
          <CardContent className="pt-2">
            <ChartContainer config={driftChartConfig} className="h-[240px] w-full">
              <BarChart
                data={DRIFT_BASELINE_DATA}
                margin={{ top: 8, right: 8, left: -16, bottom: 0 }}
              >
                <CartesianGrid vertical={false} strokeDasharray="3 3" />
                <XAxis dataKey="batch" tickLine={false} axisLine={false} />
                <YAxis tickLine={false} axisLine={false} />
                <ChartTooltip content={<ChartTooltipContent />} />
                <ReferenceLine
                  y={0.2}
                  stroke="var(--destructive)"
                  strokeDasharray="4 4"
                  strokeWidth={1.5}
                />
                <Bar dataKey="psi" fill="var(--color-psi)" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ChartContainer>
          </CardContent>
        </Card>
      </div>

      {/* Main Content Grid */}
      <div className="grid gap-5 lg:grid-cols-12">
        <Card className="overflow-hidden shadow-sm lg:col-span-8">
          <CardHeader className="flex flex-row items-center justify-between gap-3 border-b border-border">
            <div>
              <CardTitle className="text-base">Recent Evaluation Runs</CardTitle>
              <CardDescription>
                Persisted RAG &amp; LLM evaluation suites from SQLAlchemy storage
              </CardDescription>
            </div>
            <Button
              type="button"
              size="sm"
              disabled={runEvalMutation.isPending || !isAuthenticated}
              onClick={handleRunSampleEval}
              className="gap-1.5 rounded-full"
            >
              <Play className="h-3.5 w-3.5" />
              {runEvalMutation.isPending ? 'Running...' : 'Run Sample Eval'}
            </Button>
          </CardHeader>

          <CardContent className="p-0">
            {evalRuns.length === 0 ? (
              <div className="px-6 py-14 text-center">
                <FlaskConical className="mx-auto h-7 w-7 text-muted-foreground" />
                <p className="mt-3 text-sm font-medium">No evaluation runs yet</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {isAuthenticated
                    ? 'Click "Run Sample Eval" to execute and persist a live RAG check.'
                    : 'Sign in first, then run a sample evaluation or post to /api/v1/evaluation/run.'}
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-border text-[11px] uppercase tracking-wider text-muted-foreground">
                      <th className="px-6 py-3 font-medium">Suite</th>
                      <th className="px-4 py-3 font-medium">Scores</th>
                      <th className="px-4 py-3 font-medium">Cases</th>
                      <th className="px-6 py-3 text-right font-medium">Created</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {evalRuns.slice(0, 8).map((run, idx) => {
                      const id = run.id ?? run.runId ?? String(idx)
                      const suite = run.suite_name ?? run.suiteName ?? 'default'
                      const scores = run.summary_scores ?? run.summary ?? {}
                      const total = run.total_cases ?? run.totalExamples ?? 0
                      const ts = run.created_at ?? run.timestamp
                      return (
                        <tr key={id} className="transition hover:bg-muted/40">
                          <td className="px-6 py-3.5 font-medium">
                            <div>{suite}</div>
                            <div className="font-mono text-[10px] text-muted-foreground">
                              {id.slice(0, 8)}
                            </div>
                          </td>
                          <td className="px-4 py-3.5">
                            <div className="flex flex-wrap gap-1.5">
                              {Object.entries(scores).map(([metric, val]) => (
                                <Badge
                                  key={metric}
                                  variant="secondary"
                                  className="font-mono text-[10px] tabular-nums"
                                >
                                  {metric}:{Number(val).toFixed(2)}
                                </Badge>
                              ))}
                            </div>
                          </td>
                          <td className="px-4 py-3.5 font-mono tabular-nums text-muted-foreground">
                            {total}
                          </td>
                          <td className="px-6 py-3.5 text-right font-mono text-[11px] tabular-nums text-muted-foreground">
                            {ts ? new Date(ts).toLocaleTimeString() : '—'}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>

        <div className="space-y-5 lg:col-span-4">
          <Card className="shadow-sm">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="text-base">Live Batch Ingestion</CardTitle>
                <Badge variant="outline" className="font-mono text-[10px]">
                  202 Async
                </Badge>
              </div>
              <CardDescription>
                Send a schema-agnostic prediction event to{' '}
                <code className="font-mono text-foreground">/api/v1/ingest/batch</code>.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <Button
                type="button"
                variant="secondary"
                onClick={handleSendTestBatch}
                disabled={ingestStatus.type === 'loading'}
                className="w-full gap-2 rounded-full"
              >
                <Send className="h-3.5 w-3.5" />
                {ingestStatus.type === 'loading' ? 'Sending...' : 'Send Test Prediction'}
              </Button>
              {ingestStatus.message && (
                <div
                  className={`rounded-xl border px-3 py-2 font-mono text-[11px] ${
                    ingestStatus.type === 'ok'
                      ? 'border-primary/40 bg-primary/10 text-foreground'
                      : 'border-destructive/40 bg-destructive/10 text-destructive'
                  }`}
                >
                  {ingestStatus.message}
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="shadow-sm">
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Quick Jump</CardTitle>
            </CardHeader>
            <CardContent className="divide-y divide-border pt-0 text-xs">
              {[
                { label: 'Drift Detection', href: '/drift', icon: GitCompareArrows, meta: 'PSI & KS' },
                { label: 'Evaluation Suites', href: '/eval', icon: FlaskConical, meta: 'RAG / LLM' },
                { label: 'Prompt Registry', href: '/prompts', icon: FileCode2, meta: 'Versioned' },
                { label: 'Alert Rules', href: '/alerts/rules', icon: BellRing, meta: 'Webhooks' },
              ].map((item) => {
                const Icon = item.icon
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className="flex items-center justify-between py-3 text-foreground transition hover:text-muted-foreground"
                  >
                    <span className="inline-flex items-center gap-2.5 font-medium">
                      <Icon className="h-4 w-4 text-muted-foreground" />
                      {item.label}
                    </span>
                    <Badge variant="outline" className="font-mono text-[10px]">
                      {item.meta}
                    </Badge>
                  </Link>
                )
              })}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
