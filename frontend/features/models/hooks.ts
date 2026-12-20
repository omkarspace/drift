'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { modelsApi } from './api'
import type { ModelRegisterRequest } from '@/types/api'

export const modelKeys = {
  all: ['models'] as const,
  detail: (id: string) => ['models', id] as const,
}

export function useModelsQuery() {
  return useQuery({
    queryKey: modelKeys.all,
    queryFn: modelsApi.list,
  })
}

export function useModelDetailQuery(modelId: string) {
  return useQuery({
    queryKey: modelKeys.detail(modelId),
    queryFn: () => modelsApi.getById(modelId),
    enabled: Boolean(modelId),
  })
}

export function useRegisterModelMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: ModelRegisterRequest) => modelsApi.register(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: modelKeys.all })
    },
  })
}

export function useDeleteModelMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (modelId: string) => modelsApi.remove(modelId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: modelKeys.all })
    },
  })
}
