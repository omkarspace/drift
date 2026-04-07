"use client"

import { useEffect, useState } from "react"
import { api, type PlatformHealthResponse, type SimpleModelHealthResponse } from "@/lib/api"
import { PlatformHealthHeader } from "@/components/health/PlatformHealthHeader"
import { ModelHealthCard } from "@/components/health/ModelHealthCard"
import { HealthToggle } from "@/components/health/HealthToggle"
import { Loader2 } from "lucide-react"
import { AppHeader } from "@/components/app-header"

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

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }

  if (error) {
    return (
      <div className="text-center py-12">
        <p className="text-destructive">{error}</p>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background">
      <AppHeader />
      <div className="container mx-auto px-3 sm:px-4 py-4 sm:py-6 pt-16 sm:pt-20">
        <div className="glass-strong rounded-2xl border border-border/30 p-4 sm:p-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-4 mb-4 sm:mb-6">
            <h1 className="text-2xl sm:text-3xl font-bold gradient-text">Health Overview</h1>
            <HealthToggle />
          </div>
          
          {platformHealth && <PlatformHealthHeader health={platformHealth} />}
          
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-6 mt-4 sm:mt-6">
            {modelsHealth.map((model) => (
              <ModelHealthCard key={model.model_id} model={model} />
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}