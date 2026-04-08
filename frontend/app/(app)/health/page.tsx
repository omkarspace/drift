"use client"

import { useEffect, useState } from "react"
import { api, type PlatformHealthResponse, type SimpleModelHealthResponse } from "@/lib/api"
import { PlatformHealthHeader } from "@/components/health/PlatformHealthHeader"
import { ModelHealthCard } from "@/components/health/ModelHealthCard"
import { HealthToggle } from "@/components/health/HealthToggle"
import { Loader2, AlertTriangle } from "lucide-react"


export default function HealthPage() {
  const [platformHealth, setPlatformHealth] = useState<PlatformHealthResponse | null>(null)
  const [modelsHealth, setModelsHealth] = useState<SimpleModelHealthResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    async function fetchData() {
      try {
        const [health, models] = await Promise.all([
          api.getPlatformHealth(),
          api.getAllModelsHealth()
        ])
        setPlatformHealth(health)
        setModelsHealth(models)
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load health data")
      } finally {
        setLoading(false)
      }
    }
    fetchData()
  }, [])

  if (error) {
    return (
    <div className="w-full">
        <div className="w-full max-w-[1600px] mx-auto py-8 flex flex-col items-center justify-center text-center">
          <div className="premium-card glass-strong p-12 max-w-md animate-scale-in">
            <div className="inline-flex items-center justify-center w-20 h-20 rounded-3xl bg-amber-500/10 border border-amber-500/20 mb-6 text-amber-500">
              <AlertTriangle className="w-10 h-10" />
            </div>
            <h2 className="text-2xl font-black tracking-tighter mb-3 uppercase">Fleet Connection Lost</h2>
            <p className="text-muted-foreground font-medium mb-8">
              We're unable to reach the Monitoring API. Please ensure the backend services are operational.
            </p>
            <button 
              onClick={() => window.location.reload()}
              className="px-8 py-3 bg-primary text-primary-foreground font-bold rounded-xl hover:scale-105 active:scale-95 transition-all uppercase tracking-widest text-[10px]"
            >
              Retry Connection
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="w-full">
      <div className="w-full max-w-[1600px] mx-auto py-8" id="health-container">
        <div className="mb-8">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-3xl sm:text-4xl font-bold tracking-tight gradient-text mb-2">Fleet Health Monitoring</h1>
              <p className="text-muted-foreground">System-wide health status and operational metrics.</p>
            </div>
            <HealthToggle />
          </div>
        </div>

        {platformHealth && (
          <div className="mb-10 animate-scale-in">
             <PlatformHealthHeader health={platformHealth} />
          </div>
        )}
        
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {modelsHealth.map((model, idx) => (
            <div key={model.model_id} className="animate-fade-in-up" style={{ animationDelay: `${idx * 100}ms` }}>
              <ModelHealthCard model={model} />
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}