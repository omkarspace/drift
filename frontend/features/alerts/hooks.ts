'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { alertsApi } from './api'
import type { AlertRuleCreateRequest } from '@/types/api'

export const alertKeys = {
  all: ['alerts'] as const,
  rules: ['alerts', 'rules'] as const,
}

export function useAlertsQuery() {
  return useQuery({
    queryKey: alertKeys.all,
    queryFn: alertsApi.list,
    refetchInterval: 30_000,
  })
}

export function useAlertRulesQuery() {
  return useQuery({
    queryKey: alertKeys.rules,
    queryFn: alertsApi.listRules,
  })
}

export function useAcknowledgeAlertMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (alertId: string) => alertsApi.acknowledge(alertId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: alertKeys.all })
    },
  })
}

export function useCreateAlertRuleMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: AlertRuleCreateRequest) => alertsApi.createRule(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: alertKeys.rules })
    },
  })
}
