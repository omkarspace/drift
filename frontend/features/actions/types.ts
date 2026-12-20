/**
 * Domain types and pure formatting utilities for actionable observability items.
 * Replaces legacy mock-action-data.ts — data now comes strictly from the API.
 */

export type ActionPriority = 'HIGH' | 'MEDIUM' | 'LOW' | 'critical' | 'high' | 'medium' | 'low' | 'info'
export type ActionStatus = 'open' | 'acknowledged' | 'in_progress' | 'resolved'

export interface Action {
  id: string
  modelId: string
  modelName: string
  domain: 'fraud' | 'churn' | 'llm' | 'pricing' | 'inventory' | 'general'
  modelPriority: 'production' | 'staging' | 'experimental' | 'dev'
  driftType: 'data' | 'concept' | 'embedding' | 'quality' | 'latency'
  driftMetric: string
  driftPercent: number
  hoursSinceDetection: number
  actionType: 'retrain' | 'rollback' | 'investigate' | 'retune' | 'alert' | 'scale'
  why: string
  whyDetailed: string
  businessImpactScore?: number
  priority?: ActionPriority
  status: ActionStatus
  title?: string
  description?: string
  recommendedAction?: string
  createdAt?: string
}

export function getPriorityLabel(priority: ActionPriority): string {
  const upper = String(priority).toUpperCase()
  if (upper === 'CRITICAL' || upper === 'HIGH') return 'High Priority'
  if (upper === 'MEDIUM') return 'Medium Priority'
  return 'Low Priority'
}

export function getPriorityColor(priority: ActionPriority): string {
  const upper = String(priority).toUpperCase()
  if (upper === 'CRITICAL' || upper === 'HIGH') return 'text-rose-500 bg-rose-500/10 border-rose-500/30'
  if (upper === 'MEDIUM') return 'text-amber-500 bg-amber-500/10 border-amber-500/30'
  return 'text-sky-500 bg-sky-500/10 border-sky-500/30'
}

export function getDriftIcon(driftType: Action['driftType']): string {
  switch (driftType) {
    case 'data':
      return '📊'
    case 'concept':
      return '📉'
    case 'embedding':
      return '🧭'
    case 'quality':
      return '✨'
    case 'latency':
      return '⏱️'
    default:
      return '⚠️'
  }
}

export function copyAsSlack(actions: Action[]): string {
  if (!actions.length) {
    return '*Darpan Observability Summary*: All monitored models are healthy.'
  }
  const lines = actions.map(
    (a) =>
      `• *${a.modelName}* (${a.driftType} drift: ${a.driftPercent.toFixed(1)}%) — ${
        a.recommendedAction ?? 'Investigate model health'
      }`
  )
  return `*Darpan Action Queue (${actions.length} items)*\n${lines.join('\n')}`
}
