'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { evalsApi } from './api'
import type { EvalRunRequest } from '@/types/api'

export const evalKeys = {
  all: ['evals'] as const,
  metrics: ['evals', 'metrics'] as const,
  runs: (modelId?: string) => ['evals', 'runs', modelId ?? 'all'] as const,
}

export function useEvalMetricsQuery() {
  return useQuery({
    queryKey: evalKeys.metrics,
    queryFn: evalsApi.listMetrics,
  })
}

export function useEvalRunsQuery(modelId?: string) {
  return useQuery({
    queryKey: evalKeys.runs(modelId),
    queryFn: () => evalsApi.listRuns(modelId),
  })
}

export function useRunEvaluationMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: EvalRunRequest) => evalsApi.runEvaluation(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: evalKeys.all })
    },
  })
}
