import { apiClient } from '@/lib/api-client'
import type { ModelInfoResponse, ModelListResponse, ModelRegisterRequest, ModelRegisterResponse } from '@/types/api'

export const modelsApi = {
  list: () => apiClient.get<ModelListResponse>('/api/v1/models'),
  getById: (modelId: string) => apiClient.get<ModelInfoResponse>(`/api/v1/models/${encodeURIComponent(modelId)}`),
  register: (payload: ModelRegisterRequest) =>
    apiClient.post<ModelRegisterResponse>('/api/v1/models', payload),
  remove: (modelId: string) =>
    apiClient.delete<void>(`/api/v1/models/${encodeURIComponent(modelId)}`),
}
