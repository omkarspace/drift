import { apiClient } from '@/lib/api-client'
import type { EvalMetricsResponse, EvalRunRequest, EvalRunResponse } from '@/types/api'

export const evalsApi = {
  listMetrics: () => apiClient.get<EvalMetricsResponse>('/api/v1/evaluation/metrics'),
  runEvaluation: (payload: EvalRunRequest) =>
    apiClient.post<EvalRunResponse>('/api/v1/evaluation/run', payload),
  listRuns: (modelId?: string) =>
    apiClient.get<EvalRunResponse[]>(
      modelId
        ? `/api/v1/evaluation/runs?model_id=${encodeURIComponent(modelId)}`
        : '/api/v1/evaluation/runs'
    ),
}
