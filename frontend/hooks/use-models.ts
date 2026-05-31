"use client"

import { useState, useEffect, useCallback } from "react"
import { api } from "@/lib/api"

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
