"use client"

import { useState, useEffect, useCallback } from "react"
import { api } from "@/lib/api"

export interface ModelDetail {
  id: string
  name: string
  version: string
  status: string
  message: string
}

export function useModelDetail(modelId: string | undefined) {
  const [data, setData] = useState<ModelDetail | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetch = useCallback(async () => {
    if (!modelId) return
    setIsLoading(true)
    setError(null)
    try {
      const res = await api.getModelDetails(modelId)
      setData({
        id: res.model_id,
        name: res.name,
        version: res.version,
        status: res.status,
        message: res.message,
      })
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load model")
    } finally {
      setIsLoading(false)
    }
  }, [modelId])

  useEffect(() => { fetch() }, [fetch])

  return { data, isLoading, error, refetch: fetch }
}
