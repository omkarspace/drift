'use client'

import React from 'react'

interface MetricCardProps {
  label: string
  value: string | number
  delta?: string
  deltaTone?: 'positive' | 'negative' | 'neutral'
  icon?: React.ReactNode
  loading?: boolean
}

const toneClasses: Record<NonNullable<MetricCardProps['deltaTone']>, string> = {
  positive: 'text-emerald-500',
  negative: 'text-rose-500',
  neutral: 'text-muted-foreground',
}

export function MetricCard({
  label,
  value,
  delta,
  deltaTone = 'neutral',
  icon,
  loading = false,
}: MetricCardProps) {
  return (
    <div className="rounded-xl border border-border bg-card p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
          {label}
        </span>
        {icon && <div className="text-muted-foreground">{icon}</div>}
      </div>
      {loading ? (
        <div className="mt-3 h-7 w-24 animate-pulse rounded bg-muted" />
      ) : (
        <div className="mt-2 flex items-baseline gap-2">
          <span className="text-2xl font-bold tracking-tight text-foreground">{value}</span>
          {delta && (
            <span className={`text-xs font-medium ${toneClasses[deltaTone]}`}>
              {delta}
            </span>
          )}
        </div>
      )}
    </div>
  )
}
