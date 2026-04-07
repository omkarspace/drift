"use client"

import { useEffect, useState } from "react"
import { api, type ModelInfoResponse, type PlatformHealthResponse } from "@/lib/api"

export function useApi() {
  const [backendHealth, setBackendHealth] = useState<boolean>(false)
  const [modelInfo, setModelInfo] = useState<ModelInfoResponse | null>(null)
  const [platformHealth, setPlatformHealth] = useState<PlatformHealthResponse | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    async function fetchData() {
      try {
        const health = await api.getHealth()
        setBackendHealth(health.status === "healthy")
        
        const info = await api.getModelInfo()
        setModelInfo(info)
        
        const ph = await api.getPlatformHealth()
        setPlatformHealth(ph)
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to fetch data")
        setBackendHealth(false)
      } finally {
        setIsLoading(false)
      }
    }

    fetchData()
    const interval = setInterval(fetchData, 30000)
    return () => clearInterval(interval)
  }, [])

  return {
    backendHealth,
    modelInfo,
    platformHealth,
    isLoading,
    error,
  }
}