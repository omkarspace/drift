import { apiClient } from '@/lib/api-client'
import type {
  PromptCreateRequest,
  PromptDiffResponse,
  PromptResponse,
  PromptSummaryResponse,
} from '@/types/api'

export const promptsApi = {
  list: () => apiClient.get<PromptSummaryResponse[]>('/api/v1/prompts'),
  get: (name: string) => apiClient.get<PromptResponse>(`/api/v1/prompts/${encodeURIComponent(name)}`),
  create: (payload: PromptCreateRequest) =>
    apiClient.post<PromptResponse>('/api/v1/prompts', payload),
  diff: (name: string, v1: number, v2: number) =>
    apiClient.get<PromptDiffResponse>(
      `/api/v1/prompts/${encodeURIComponent(name)}/diff?v1=${v1}&v2=${v2}`
    ),
}
