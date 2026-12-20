import { apiClient } from '@/lib/api-client'

export interface DriftSummary {
  model_id: string
  psi: number
  ks_statistic?: number
  severity: 'stable' | 'moderate' | 'significant'
  timestamp: string
}

export const driftApi = {
  getStatus: (modelId: string) =>
    apiClient.get<DriftSummary>(`/api/v1/reflection/status/${encodeURIComponent(modelId)}`),
  getHistory: (modelId: string, limit = 30) =>
    apiClient.get<DriftSummary[]>(
      `/api/v1/reflection/history/${encodeURIComponent(modelId)}?limit=${limit}`
    ),
}
