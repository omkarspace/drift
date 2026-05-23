"use client"

import { useState } from "react"
import { 
  Activity, 
  CheckCircle2, 
  AlertTriangle, 
  XCircle,
  Clock,
  Zap,
  TrendingUp,
  Database,
  Server,
  RefreshCw
} from "lucide-react"

interface ComponentHealth {
  name: string
  status: "healthy" | "degraded" | "unhealthy"
  message: string
  details?: Record<string, any>
}

interface ModelHealth {
  model_id: string
  status: string
  score: number
  uptime_percentage: number
  avg_latency_ms: number
  error_rate: number
  components: ComponentHealth[]
}

const systemComponents: ComponentHealth[] = [
  { name: "API", status: "healthy", message: "API responding normally" },
  { name: "Database", status: "healthy", message: "PostgreSQL connection healthy" },
  { name: "Cache", status: "healthy", message: "Redis connected" },
  { name: "Background Jobs", status: "healthy", message: "No backlog" },
]

const mockModels: ModelHealth[] = [
  { 
    model_id: "churn-prediction-v2", 
    status: "healthy", 
    score: 0.92,
    uptime_percentage: 99.9,
    avg_latency_ms: 45,
    error_rate: 0.01,
    components: [
      { name: "Accuracy", status: "healthy", message: "92% accuracy" },
      { name: "Latency", status: "healthy", message: "P99: 45ms" },
      { name: "Drift", status: "healthy", message: "Drift: 0.08" },
    ]
  },
  { 
    model_id: "fraud-detector", 
    status: "degraded", 
    score: 0.65,
    uptime_percentage: 98.5,
    avg_latency_ms: 180,
    error_rate: 0.04,
    components: [
      { name: "Accuracy", status: "healthy", message: "88% accuracy" },
      { name: "Latency", status: "degraded", message: "P99: 180ms" },
      { name: "Drift", status: "unhealthy", message: "Drift: 0.32" },
    ]
  },
  { 
    model_id: "recommendation-engine", 
    status: "healthy", 
    score: 0.89,
    uptime_percentage: 99.8,
    avg_latency_ms: 62,
    error_rate: 0.02,
    components: [
      { name: "Accuracy", status: "healthy", message: "85% accuracy" },
      { name: "Latency", status: "healthy", message: "P99: 62ms" },
      { name: "Drift", status: "healthy", message: "Drift: 0.05" },
    ]
  },
]

export default function HealthPage() {
  const [refreshing, setRefreshing] = useState(false)
  const [selectedModel, setSelectedModel] = useState<string | null>(null)

  const handleRefresh = async () => {
    setRefreshing(true)
    await new Promise(r => setTimeout(r, 1000))
    setRefreshing(false)
  }

  const getStatusIcon = (status: string) => {
    switch(status) {
      case "healthy": return <CheckCircle2 className="h-5 w-5 text-foreground" />
      case "degraded": return <AlertTriangle className="h-5 w-5 text-muted-foreground" />
      case "unhealthy": return <XCircle className="h-5 w-5 text-destructive" />
      default: return <Activity className="h-5 w-5 text-muted-foreground" />
    }
  }

  const getStatusColor = (status: string) => {
    switch(status) {
      case "healthy": return "bg-secondary border-border"
      case "degraded": return "bg-secondary border-border"
      case "unhealthy": return "bg-destructive/20 border-destructive/30"
      default: return "bg-muted"
    }
  }

  const overallHealth = mockModels.every(m => m.status === "healthy") 
    ? "healthy" 
    : mockModels.some(m => m.status === "unhealthy") 
      ? "unhealthy" 
      : "degraded"

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">System Health</h1>
          <p className="text-muted-foreground">Monitor model and infrastructure health</p>
        </div>
        <button 
          onClick={handleRefresh}
          disabled={refreshing}
          className="inline-flex items-center gap-2 px-4 py-2 border border-border rounded-lg hover:bg-muted"
        >
          <RefreshCw className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`} />
          Refresh
        </button>
      </div>

      {/* Overall Status */}
      <div className={`p-6 rounded-xl border ${getStatusColor(overallHealth)}`}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            {getStatusIcon(overallHealth)}
            <div>
              <h2 className="text-lg font-semibold capitalize">System {overallHealth}</h2>
              <p className="text-sm text-muted-foreground">
                {mockModels.length} models • {systemComponents.filter(c => c.status === "healthy").length}/{systemComponents.length} components healthy
              </p>
            </div>
          </div>
          <div className="text-right">
            <div className="text-3xl font-bold">
              {Math.round(mockModels.reduce((acc, m) => acc + m.score, 0) / mockModels.length * 100)}%
            </div>
            <p className="text-sm text-muted-foreground">Overall Score</p>
          </div>
        </div>
      </div>

      {/* System Components */}
      <div>
        <h3 className="text-lg font-semibold mb-4">Infrastructure</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {systemComponents.map((comp) => (
            <div 
              key={comp.name}
              className={`p-4 rounded-xl border ${getStatusColor(comp.status)}`}
            >
              <div className="flex items-center gap-2 mb-2">
                {comp.name === "API" && <Server className="h-4 w-4" />}
                {comp.name === "Database" && <Database className="h-4 w-4" />}
                {comp.name === "Cache" && <Zap className="h-4 w-4" />}
                {comp.name === "Background Jobs" && <Activity className="h-4 w-4" />}
                <span className="font-medium">{comp.name}</span>
              </div>
              <p className="text-sm text-muted-foreground">{comp.message}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Models */}
      <div>
        <h3 className="text-lg font-semibold mb-4">Model Health</h3>
        <div className="space-y-3">
          {mockModels.map((model) => (
            <div 
              key={model.model_id}
              onClick={() => setSelectedModel(selectedModel === model.model_id ? null : model.model_id)}
              className="p-4 rounded-xl border border-border bg-card/50 hover:bg-card cursor-pointer transition-colors"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  {getStatusIcon(model.status)}
                  <div>
                    <h4 className="font-medium">{model.model_id}</h4>
                    <div className="flex items-center gap-4 text-sm text-muted-foreground mt-1">
                      <span className="flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {model.avg_latency_ms}ms
                      </span>
                      <span className="flex items-center gap-1">
                        <TrendingUp className="h-3 w-3" />
                        {model.error_rate * 100}% errors
                      </span>
                      <span>{model.uptime_percentage}% uptime</span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <div className="text-right">
                    <div className="text-2xl font-bold text-muted-foreground">
                      {Math.round(model.score * 100)}%
                    </div>
                    <p className="text-xs text-muted-foreground">Health Score</p>
                  </div>
                </div>
              </div>

              {/* Expanded details */}
              {selectedModel === model.model_id && (
                <div className="mt-4 pt-4 border-t border-border grid grid-cols-3 gap-4">
                  {model.components.map((comp) => (
                    <div key={comp.name}>
                      <div className="flex items-center gap-2 mb-1">
                        {getStatusIcon(comp.status)}
                        <span className="text-sm font-medium">{comp.name}</span>
                      </div>
                      <p className="text-xs text-muted-foreground">{comp.message}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}