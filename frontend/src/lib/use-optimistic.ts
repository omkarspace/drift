"use client"

import { useState, useCallback, useRef } from "react"

interface UseOptimisticOptions<T> {
  onSuccess?: (data: T) => void
  onError?: (error: Error, rollbackData: T) => void
  onSettled?: () => void
}

interface UseOptimisticReturn<T> {
  data: T
  setData: React.Dispatch<React.SetStateAction<T>>
  optimisticUpdate: (
    optimisticData: T,
    asyncAction: () => Promise<T>
  ) => Promise<void>
  isSyncing: boolean
  error: Error | null
}

export function useOptimistic<T>(
  initialData: T,
  options: UseOptimisticOptions<T> = {}
): UseOptimisticReturn<T> {
  const [data, setData] = useState<T>(initialData)
  const [isSyncing, setIsSyncing] = useState(false)
  const [error, setError] = useState<Error | null>(null)
  const rollbackDataRef = useRef<T>(initialData)

  const optimisticUpdate = useCallback(
    async (optimisticData: T, asyncAction: () => Promise<T>) => {
      // Store current data for rollback
      rollbackDataRef.current = data

      // 1. Immediately update UI (optimistic)
      setData(optimisticData)
      setIsSyncing(true)
      setError(null)

      try {
        // 2. Execute async action in background
        const result = await asyncAction()

        // 3. Update with server response
        setData(result)
        options.onSuccess?.(result)
      } catch (err) {
        // 4. Rollback on error
        const error = err instanceof Error ? err : new Error("Unknown error")
        setData(rollbackDataRef.current)
        setError(error)
        options.onError?.(error, rollbackDataRef.current)
      } finally {
        setIsSyncing(false)
        options.onSettled?.()
      }
    },
    [data, options]
  )

  return {
    data,
    setData,
    optimisticUpdate,
    isSyncing,
    error,
  }
}

// Example usage:
// const { data: alerts, optimisticUpdate, isSyncing } = useOptimistic(initialAlerts)
//
// const dismissAlert = async (alertId: string) => {
//   const alert = alerts.find(a => a.id === alertId)
//   if (!alert) return
//
//   await optimisticUpdate(
//     alerts.filter(a => a.id !== alertId), // Optimistic update
//     () => api.dismissAlert(alertId)        // Async action
//   )
// }
