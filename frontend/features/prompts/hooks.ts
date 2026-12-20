'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { promptsApi } from './api'
import type { PromptCreateRequest } from '@/types/api'

export const promptKeys = {
  all: ['prompts'] as const,
  detail: (name: string) => ['prompts', name] as const,
}

export function usePromptsQuery() {
  return useQuery({
    queryKey: promptKeys.all,
    queryFn: promptsApi.list,
  })
}

export function usePromptDetailQuery(name: string) {
  return useQuery({
    queryKey: promptKeys.detail(name),
    queryFn: () => promptsApi.get(name),
    enabled: Boolean(name),
  })
}

export function useCreatePromptMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: PromptCreateRequest) => promptsApi.create(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: promptKeys.all })
    },
  })
}
