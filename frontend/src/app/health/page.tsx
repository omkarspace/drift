"use client"

import { useEffect, useState } from "react"
import { api, type PlatformHealthResponse, type SimpleModelHealthResponse } from "@/lib/api"
import { PlatformHealthHeader } from "@/components/health/PlatformHealthHeader"
import { ModelHealthCard } from "@/components/health/ModelHealthCard"
import { HealthToggle } from "@/components/health/HealthToggle"
import { Loader2 } from "lucide-react"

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
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold">Health Overview</h1>
        <HealthToggle />
      </div>
      
      {platformHealth && <PlatformHealthHeader health={platformHealth} />}
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {modelsHealth.map((model) => (
          <ModelHealthCard key={model.model_id} model={model} />
        ))}
      </div>
    </div>
  )
}
