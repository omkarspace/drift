'use client'

import { useQuery } from '@tanstack/react-query'
import { driftApi } from './api'

export const driftKeys = {
  status: (modelId: string) => ['drift', 'status', modelId] as const,
  history: (modelId: string, limit: number) => ['drift', 'history', modelId, limit] as const,
}

export function useDriftStatusQuery(modelId: string) {
  return useQuery({
    queryKey: driftKeys.status(modelId),
    queryFn: () => driftApi.getStatus(modelId),
    enabled: Boolean(modelId),
  })
}

export function useDriftHistoryQuery(modelId: string, limit = 30) {
  return useQuery({
    queryKey: driftKeys.history(modelId, limit),
    queryFn: () => driftApi.getHistory(modelId, limit),
    enabled: Boolean(modelId),
  })
}
