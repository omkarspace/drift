/**
 * Prometheus metrics utilities with proper error handling and caching
 */

'use client'

import { useState, useEffect, useCallback, useRef } from 'react'

const PROMETHEUS_URL = process.env.NEXT_PUBLIC_PROMETHEUS_URL || 
                     (typeof window !== 'undefined' ? window.ENV?.PROMETHEUS_URL : null) ||
                     'http://localhost:9090'

const CACHE_TTL_MS = 30000
const STALE_WHILE_REVALIDATE_MS = 60000

export type MetricDataPoint = {
  timestamp: number
  value: number
}

export interface MetricCache {
  data: MetricDataPoint[]
  fetchedAt: number
  error: string | null
}

const metricCache = new Map<string, MetricCache>()

export const METRICS = {
  mirrorDifferential: 'darpan_mirror_differential',
  predictionReflection: 'darpan_prediction_reflection',
  accuracy: 'darpan_accuracy',
  precision: 'darpan_precision',
  recall: 'darpan_recall',
  f1: 'darpan_f1_score',
  missingValues: 'darpan_missing_ratio',
}

function getCachedData(key: string): MetricDataPoint[] | null {
  const cached = metricCache.get(key)
  if (!cached) return null
  
  const now = Date.now()
  if (now - cached.fetchedAt > STALE_WHILE_REVALIDATE_MS) {
    metricCache.delete(key)
    return null
  }
  
  if (cached.error && now - cached.fetchedAt > CACHE_TTL_MS) {
    return null
  }
  
  return cached.data
}

function setCachedData(key: string, data: MetricDataPoint[], error: string | null = null): void {
  metricCache.set(key, { data, fetchedAt: Date.now(), error })
}

function isCacheValid(key: string): boolean {
  const cached = metricCache.get(key)
  if (!cached) return false
  return Date.now() - cached.fetchedAt < CACHE_TTL_MS
}

export async function getMetricValue(metricName: string): Promise<number | null> {
  const cacheKey = `value:${metricName}`
  const cachedData = getCachedData(cacheKey)
  
  if (cachedData && cachedData.length > 0) {
    const value = parseFloat(cachedData[0].value as unknown as string)
    return isNaN(value) ? null : value
  }
  
  try {
    const query = `avg(${metricName})`
    const response = await fetch(
      `${PROMETHEUS_URL}/api/v1/query?query=${encodeURIComponent(query)}`
    )
    
    if (!response.ok) {
      throw new Error(`Prometheus error: ${response.status}`)
    }
    
    const data = await response.json()
    
    if (data.status === 'success' && data.data.result.length > 0) {
      const value = parseFloat(data.data.result[0].value[1])
      const result = isNaN(value) ? null : value
      
      if (result !== null) {
        setCachedData(cacheKey, [{ timestamp: Date.now(), value: result }])
      }
      
      return result
    }
    return null
  } catch (error) {
    console.error(`Failed to fetch metric ${metricName}:`, error)
    setCachedData(cacheKey, [], error instanceof Error ? error.message : 'Unknown error')
    return null
  }
}

export async function getMetricHistory(
  metricName: string,
  duration: string = '1h'
): Promise<MetricDataPoint[]> {
  const cacheKey = `history:${metricName}:${duration}`
  const cachedData = getCachedData(cacheKey)
  
  if (cachedData && isCacheValid(cacheKey)) {
    return cachedData
  }
  
  try {
    const query = `avg_over_time(${metricName}[${duration}])`
    const response = await fetch(
      `${PROMETHEUS_URL}/api/v1/query_range?query=${encodeURIComponent(query)}&step=1m`
    )
    
    if (!response.ok) {
      throw new Error(`Prometheus error: ${response.status}`)
    }
    
    const data = await response.json()
    
    if (data.status === 'success' && data.data.result.length > 0) {
      const result = data.data.result[0].values.map((v: [number, string]) => ({
        timestamp: v[0] * 1000,
        value: parseFloat(v[1]),
      }))
      
      setCachedData(cacheKey, result)
      return result
    }
    
    setCachedData(cacheKey, [])
    return []
  } catch (error) {
    console.error(`Failed to fetch metric history for ${metricName}:`, error)
    const cached = metricCache.get(cacheKey)
    if (cached?.data) {
      return cached.data
    }
    setCachedData(cacheKey, [], error instanceof Error ? error.message : 'Unknown error')
    return []
  }
}

export function useMetricHistory(
  metricName: string,
  duration: string = '1h',
  refreshInterval: number = 30000,
  enabled: boolean = true
): { data: MetricDataPoint[]; loading: boolean; error: string | null; refetch: () => void } {
  const [data, setData] = useState<MetricDataPoint[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [trigger, setTrigger] = useState(0)
  const abortRef = useRef<AbortController>()

  const fetchData = useCallback(async () => {
    if (!enabled) {
      setLoading(false)
      return
    }
    
    if (abortRef.current) {
      abortRef.current.abort()
    }
    abortRef.current = new AbortController()

    try {
      setLoading(true)
      setError(null)
      
      const result = await getMetricHistory(metricName, duration)
      setData(result)
      
      const cached = metricCache.get(`history:${metricName}:${duration}`)
      setError(cached?.error || null)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to fetch')
    } finally {
      setLoading(false)
    }
  }, [metricName, duration, enabled, trigger])

  useEffect(() => {
    fetchData()
    
    const interval = setInterval(fetchData, refreshInterval)

    return () => {
      clearInterval(interval)
      if (abortRef.current) {
        abortRef.current.abort()
      }
    }
  }, [fetchData, refreshInterval])

  const refetch = useCallback(() => {
    setTrigger(t => t + 1)
  }, [])

  return { data, loading, error, refetch }
}

export function useMetricValue(
  metricName: string,
  refreshInterval: number = 30000,
  enabled: boolean = true
): { value: number | null; loading: boolean; error: string | null; refetch: () => void } {
  const [value, setValue] = useState<number | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [trigger, setTrigger] = useState(0)

  const fetchValue = useCallback(async () => {
    if (!enabled) {
      setLoading(false)
      return
    }

    try {
      setLoading(true)
      setError(null)
      
      const result = await getMetricValue(metricName)
      setValue(result)
      
      const cached = metricCache.get(`value:${metricName}`)
      setError(cached?.error || null)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to fetch')
    } finally {
      setLoading(false)
    }
  }, [metricName, enabled, trigger])

  useEffect(() => {
    fetchValue()
    const interval = setInterval(fetchValue, refreshInterval)
    return () => clearInterval(interval)
  }, [fetchValue, refreshInterval])

  const refetch = useCallback(() => {
    setTrigger(t => t + 1)
  }, [])

  return { value, loading, error, refetch }
}

export function clearMetricCache(): void {
  metricCache.clear()
}