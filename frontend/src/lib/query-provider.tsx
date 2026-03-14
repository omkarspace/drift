/**
 * React Query Provider and Hooks
 * 
 * Provides centralized data fetching, caching, and state management
 * for the ML Monitoring dashboard.
 * 
 * Features:
 * - Automatic background refetching
 * - Request deduplication
 * - Stale-while-revalidate caching
 * - Optimistic updates
 * - Error boundary integration
 */

"use client"

import React, { useState } from "react"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { ReactQueryDevtools } from "@tanstack/react-query-devtools"

export interface QueryConfig {
  /** Time in milliseconds before cached data becomes stale */
  staleTime?: number
  /** Time in milliseconds until cached data is garbage collected */
  gcTime?: number
  /** Number of retries on error */
  retry?: number | false
  /** Disable refetching on window focus */
  refetchOnWindowFocus?: boolean
  /** Disable refetching on mount */
  refetchOnMount?: boolean
  /** Enable background refetching */
  refetchInterval?: number
  /** Pre-fetch data when cursor hovers over link */
  prefetchOnHover?: boolean
}

// Default configuration for ML monitoring queries
export const DEFAULT_QUERY_CONFIG: QueryConfig = {
  staleTime: 30000, // 30 seconds
  gcTime: 300000, // 5 minutes
  retry: 2,
  refetchOnWindowFocus: true,
  refetchOnMount: true,
}

// Create a client
export function createQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        ...DEFAULT_QUERY_CONFIG,
        staleTime: 30000,
        gcTime: 300000,
      },
      mutations: {
        retry: 1,
      },
    },
  })
}

// Make sure to create query client outside component to avoid recreation
let queryClient: QueryClient | undefined

function getQueryClient() {
  if (typeof window === "undefined") {
    // Server: always create a new query client
    return createQueryClient()
  }
  // Browser: reuse query client if exists
  if (!queryClient) {
    queryClient = createQueryClient()
  }
  return queryClient
}

export function QueryProvider({ children }: { children: React.ReactNode }) {
  const [client] = useState(() => getQueryClient())
  
  return (
    <QueryClientProvider client={client}>
      {children}
      <ReactQueryDevtools initialIsOpen={false} />
    </QueryClientProvider>
  )
}

// Re-export hooks for convenience
export { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"


/**
 * Custom hooks for ML Monitoring data fetching
 */

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"

// API base URL - could be from environment
const API_BASE = typeof window !== "undefined" 
  ? process.env.NEXT_PUBLIC_API_URL || "/api/v1"
  : ""

/**
 * Fetch wrapper with error handling
 */
async function fetchApi<T>(url: string, options?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE}${url}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...options?.headers,
    },
  })
  
  if (!response.ok) {
    const error = await response.json().catch(() => ({ detail: "Request failed" }))
    throw new Error(error.detail || `HTTP ${response.status}`)
  }
  
  return response.json()
}

/**
 * Hook for fetching model metrics
 */
export function useModelMetrics(modelId?: string, timeRange?: string) {
  return useQuery({
    queryKey: ["model-metrics", modelId, timeRange],
    queryFn: () => 
      fetchApi<any[]>(`/model/metrics?model_id=${modelId}&time_range=${timeRange}`),
    enabled: !!modelId,
    staleTime: 15000, // 15 seconds for metrics
  })
}

/**
 * Hook for fetching drift detection results
 */
export function useDriftDetection(modelId: string) {
  return useQuery({
    queryKey: ["drift", modelId],
    queryFn: () => 
      fetchApi<any>(`/drift/latest/${modelId}`),
    staleTime: 60000, // 1 minute for drift data
    refetchInterval: 60000, // Refetch every minute
  })
}

/**
 * Hook for triggering drift detection
 */
export function useTriggerDriftDetection() {
  const queryClient = useQueryClient()
  
  return useMutation({
    mutationFn: (data: { model_name: string; production_data_path: string; reference_data_path: string }) =>
      fetchApi<{ task_id: string }>("/drift/detect", {
        method: "POST",
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      // Invalidate drift queries to refetch
      queryClient.invalidateQueries({ queryKey: ["drift"] })
    },
  })
}

/**
 * Hook for checking drift detection task status
 */
export function useDriftTaskStatus(taskId: string) {
  return useQuery({
    queryKey: ["drift-task", taskId],
    queryFn: () => 
      fetchApi<any>(`/drift/status/${taskId}`),
    staleTime: 5000, // 5 seconds for task status
    refetchInterval: 5000, // Check every 5 seconds
  })
}

/**
 * Hook for fetching alert history
 */
export function useAlerts(limit: number = 50) {
  return useQuery({
    queryKey: ["alerts", limit],
    queryFn: () => 
      fetchApi<any[]>(`/alerts?limit=${limit}`),
    staleTime: 30000, // 30 seconds
    refetchInterval: 30000, // Check every 30 seconds
  })
}

/**
 * Hook for fetching model info
 */
export function useModelInfo() {
  return useQuery({
    queryKey: ["model-info"],
    queryFn: () => 
      fetchApi<any>("/model/info"),
    staleTime: 60000, // 1 minute
  })
}

/**
 * Hook for fetching slice metrics
 */
export function useSliceMetrics(modelId: string, sliceBy: string) {
  return useQuery({
    queryKey: ["slice-metrics", modelId, sliceBy],
    queryFn: () => 
      fetchApi<any[]>(`/metrics/slices?model_id=${modelId}&slice_by=${sliceBy}`),
    enabled: !!modelId && !!sliceBy,
    staleTime: 30000,
  })
}

/**
 * Hook for prediction data with caching
 */
export function usePrediction(data: any) {
  return useMutation({
    mutationFn: (predictionData: any) =>
      fetchApi<any>("/predict", {
        method: "POST",
        body: JSON.stringify(predictionData),
      }),
  })
}

/**
 * Prefetch data for better UX
 */
export function usePrefetch() {
  const queryClient = useQueryClient()
  
  return {
    prefetchModelMetrics: (modelId: string) => {
      queryClient.prefetchQuery({
        queryKey: ["model-metrics", modelId],
        queryFn: () => fetchApi<any[]>(`/model/metrics?model_id=${modelId}`),
        staleTime: 15000,
      })
    },
    prefetchDrift: (modelId: string) => {
      queryClient.prefetchQuery({
        queryKey: ["drift", modelId],
        queryFn: () => fetchApi<any>(`/drift/latest/${modelId}`),
        staleTime: 60000,
      })
    },
  }
}
