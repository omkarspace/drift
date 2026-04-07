import { useState, useCallback } from 'react'

type AsyncState<T> = {
  data: T | null
  loading: boolean
  error: string | null
}

export function useOptimistic<T>(
  initialValue: T | null = null
): [AsyncState<T>, (asyncFn: () => Promise<T>) => void] {
  const [state, setState] = useState<AsyncState<T>>({
    data: initialValue,
    loading: false,
    error: null,
  })

  const execute = useCallback(async (asyncFn: () => Promise<T>) => {
    setState(prev => ({ ...prev, loading: true, error: null }))
    try {
      const result = await asyncFn()
      setState({ data: result, loading: false, error: null })
    } catch (err) {
      setState(prev => ({
        ...prev,
        loading: false,
        error: err instanceof Error ? err.message : 'An error occurred',
      }))
    }
  }, [])

  return [state, execute]
}