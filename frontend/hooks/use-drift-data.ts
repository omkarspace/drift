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
