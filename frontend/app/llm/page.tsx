"use client"

import { useEffect, useState } from "react"
import { Bot, Clock, DollarSign, ThumbsUp, ThumbsDown, AlertTriangle, TrendingUp, TrendingDown, Minus } from "lucide-react"
import { api, type LLMMetricsResponse } from "@/lib/api"
import { AppHeader } from "@/components/app-header"

export default function LLMPage() {
  const [selectedModel, setSelectedModel] = useState<string>("gpt-4-customer-support")
  const [selectedWindow, setSelectedWindow] = useState<string>("24h")
  const [metrics, setMetrics] = useState<LLMMetricsResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [models, setModels] = useState<string[]>([])

  useEffect(() => {
    async function fetchModels() {
      try {
        const data = await api.listLLMModels()
        setModels(data.models)
        if (data.models.length > 0 && !selectedModel) {
          setSelectedModel(data.models[0])
        }
      } catch (err) {
        console.error("Failed to fetch LLM models:", err)
      }
    }
    fetchModels()
  }, [])

  useEffect(() => {
    async function fetchMetrics() {
      if (!selectedModel) return
      setLoading(true)
      setError(null)
      try {
        const data = await api.getLLMMetrics(selectedModel, selectedWindow)
        setMetrics(data)
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load metrics")
      } finally {
        setLoading(false)
      }
    }

    fetchMetrics()
  }, [selectedModel, selectedWindow])

  const formatCost = (cost: number) => {
    if (cost < 0.01) return `$${(cost * 1000).toFixed(2)}m`
    return `$${cost.toFixed(2)}`
  }

  const formatLatency = (ms: number) => {
    if (ms < 1000) return `${ms.toFixed(0)}ms`
    return `${(ms / 1000).toFixed(1)}s`
  }

  const getTrendIcon = (trend: string) => {
    switch (trend) {
      case "increasing":
        return <TrendingUp className="h-4 w-4 text-red-500" />
      case "decreasing":
        return <TrendingDown className="h-4 w-4 text-green-500" />
      default:
        return <Minus className="h-4 w-4 text-muted-foreground" />
    }
  }

  const sampleModels = ["gpt-4-customer-support", "claude-support-bot", "mistral-support"]
  const displayModels = models.length > 0 ? models : sampleModels

  return (
    <div className="min-h-screen bg-background">
      <AppHeader />
      
      <main className="container mx-auto px-3 sm:px-4 py-4 sm:py-6 pt-16 sm:pt-20">
        <div className="glass-strong rounded-2xl border border-border/30 p-4 sm:p-6">
          <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4 mb-4 sm:mb-6">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500/20 to-cyan-500/20 border border-border/30">
              <Bot className="h-6 w-6 text-emerald-400" />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-bold gradient-text">LLM Monitoring</h1>
              <p className="text-sm text-muted-foreground">
                Track LLM performance, costs, and quality
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-4 mb-6">
            <select
              value={selectedModel}
              onChange={(e) => setSelectedModel(e.target.value)}
              className="px-4 py-2.5 rounded-lg border bg-card border-border/50 text-foreground focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
            >
              {displayModels.map((model) => (
                <option key={model} value={model}>
                  {model}
                </option>
              ))}
            </select>

            <select
              value={selectedWindow}
              onChange={(e) => setSelectedWindow(e.target.value)}
              className="px-4 py-2.5 rounded-lg border bg-card border-border/50 text-foreground focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
            >
              <option value="1h">Last Hour</option>
              <option value="6h">Last 6 Hours</option>
              <option value="24h">Last 24 Hours</option>
              <option value="7d">Last 7 Days</option>
              <option value="30d">Last 30 Days</option>
            </select>
          </div>

          {loading && (
          <div className="flex items-center justify-center py-12">
            <div className="h-8 w-8 border-2 border-primary/30 border-t-primary animate-spin rounded-full" />
          </div>
        )}

        {error && (
          <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-red-500">
            {error}
          </div>
        )}

        {!loading && !error && metrics && (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-6 sm:mb-8">
              <div className="rounded-lg border p-4">
                <div className="flex items-center gap-2 text-muted-foreground mb-2">
                  <DollarSign className="h-4 w-4" />
                  <span className="text-sm">Total Cost</span>
                </div>
                <div className="text-2xl font-bold">{formatCost(metrics.total_cost_usd)}</div>
                <div className="flex items-center gap-1 text-xs text-muted-foreground mt-1">
                  {getTrendIcon(metrics.cost_trend)}
                  <span>Cost trend: {metrics.cost_trend}</span>
                </div>
              </div>

              <div className="rounded-lg border p-4">
                <div className="flex items-center gap-2 text-muted-foreground mb-2">
                  <Clock className="h-4 w-4" />
                  <span className="text-sm">Avg Latency</span>
                </div>
                <div className="text-2xl font-bold">{formatLatency(metrics.avg_latency_ms)}</div>
                <div className="flex items-center gap-1 text-xs text-muted-foreground mt-1">
                  {getTrendIcon(metrics.latency_trend)}
                  <span>p95: {formatLatency(metrics.p95_latency_ms)}</span>
                </div>
              </div>

              <div className="rounded-lg border p-4">
                <div className="flex items-center gap-2 text-muted-foreground mb-2">
                  <Bot className="h-4 w-4" />
                  <span className="text-sm">Total Requests</span>
                </div>
                <div className="text-2xl font-bold">{metrics.total_requests.toLocaleString()}</div>
                <div className="text-xs text-muted-foreground mt-1">
                  Avg {metrics.avg_prompt_tokens + metrics.avg_completion_tokens} tokens/req
                </div>
              </div>

              <div className="rounded-lg border p-4">
                <div className="flex items-center gap-2 text-muted-foreground mb-2">
                  <ThumbsUp className="h-4 w-4" />
                  <span className="text-sm">Quality</span>
                </div>
                <div className="text-2xl font-bold">
                  {metrics.thumbs_up_rate !== null
                    ? `${(metrics.thumbs_up_rate * 100).toFixed(1)}%`
                    : "N/A"}
                </div>
                <div className="flex items-center gap-1 text-xs text-muted-foreground mt-1">
                  {getTrendIcon(metrics.quality_trend)}
                  <span>Quality trend: {metrics.quality_trend}</span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="rounded-lg border p-4">
                <h3 className="font-semibold mb-4">Token Usage</h3>
                <div className="space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-muted-foreground">Prompt Tokens (avg)</span>
                    <span className="font-medium">{metrics.avg_prompt_tokens.toFixed(0)}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-muted-foreground">Completion Tokens (avg)</span>
                    <span className="font-medium">{metrics.avg_completion_tokens.toFixed(0)}</span>
                  </div>
                  <div className="flex justify-between items-center pt-3 border-t">
                    <span className="text-sm text-muted-foreground">Total Tokens</span>
                    <span className="font-medium">
                      {(
                        (metrics.avg_prompt_tokens + metrics.avg_completion_tokens) *
                        metrics.total_requests
                      ).toLocaleString()}
                    </span>
                  </div>
                </div>
              </div>

              <div className="rounded-lg border p-4">
                <h3 className="font-semibold mb-4">Quality Metrics</h3>
                <div className="space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-muted-foreground">Thumbs Up Rate</span>
                    <span className="font-medium text-green-500">
                      {metrics.thumbs_up_rate !== null
                        ? `${(metrics.thumbs_up_rate * 100).toFixed(1)}%`
                        : "N/A"}
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-muted-foreground">Flagged Rate</span>
                    <span className="font-medium text-red-500">
                      {metrics.flagged_rate !== null
                        ? `${(metrics.flagged_rate * 100).toFixed(2)}%`
                        : "N/A"}
                    </span>
                  </div>
                  <div className="flex justify-between items-center pt-3 border-t">
                    <span className="text-sm text-muted-foreground">Quality Trend</span>
                    <span className="flex items-center gap-1">
                      {getTrendIcon(metrics.quality_trend)}
                      <span className="capitalize">{metrics.quality_trend}</span>
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-8 rounded-lg border p-4">
              <div className="flex items-center gap-2 mb-4">
                <AlertTriangle className="h-5 w-5 text-yellow-500" />
                <h3 className="font-semibold">Cost Projection</h3>
              </div>
              <p className="text-sm text-muted-foreground">
                At current rate ({formatCost(metrics.total_cost_usd)}/{selectedWindow}), estimated monthly cost:{" "}
                <span className="font-medium text-foreground">
                  {selectedWindow === "24h"
                    ? formatCost(metrics.total_cost_usd * 30)
                    : selectedWindow === "7d"
                    ? formatCost(metrics.total_cost_usd * 4)
                    : formatCost(metrics.total_cost_usd)}
                </span>
              </p>
            </div>
          </>
        )}
        </div>
      </main>
    </div>
  )
}