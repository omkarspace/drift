import { apiClient } from '@/lib/api-client'
import type { AlertResponse, AlertRuleCreateRequest, AlertRuleResponse } from '@/types/api'

export const alertsApi = {
  list: () => apiClient.get<AlertResponse[]>('/api/v1/alerts'),
  acknowledge: (alertId: string) =>
    apiClient.post<AlertResponse>(`/api/v1/alerts/${encodeURIComponent(alertId)}/acknowledge`),
  listRules: () => apiClient.get<AlertRuleResponse[]>('/api/v1/alerts/rules'),
  createRule: (payload: AlertRuleCreateRequest) =>
    apiClient.post<AlertRuleResponse>('/api/v1/alerts/rules', payload),
}
