"use client"

import * as React from "react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Brain, Activity, BarChart3, AlertTriangle, Plus } from "lucide-react"

interface EmptyStateProps {
  icon?: React.ReactNode
  title: string
  description: string
  action?: {
    label: string
    onClick: () => void
    variant?: "default" | "outline" | "secondary"
  }
  secondaryAction?: {
    label: string
    onClick: () => void
  }
  className?: string
}

export function EmptyState({
  icon,
  title,
  description,
  action,
  secondaryAction,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center text-center py-12 px-6",
        className
      )}
    >
      {/* Icon */}
      {icon && (
        <div className="mb-6 p-4 rounded-2xl bg-neutral-200/50">
          {icon}
        </div>
      )}

      {/* Title */}
      <h3 className="text-xl font-semibold text-foreground mb-2">
        {title}
      </h3>

      {/* Description */}
      <p className="text-muted-foreground max-w-md mb-6">
        {description}
      </p>

      {/* Actions */}
      {(action || secondaryAction) && (
        <div className="flex flex-col sm:flex-row gap-3">
          {action && (
            <Button
              onClick={action.onClick}
              variant={action.variant || "default"}
              className="gap-2"
            >
              <Plus className="h-4 w-4" />
              {action.label}
            </Button>
          )}
          {secondaryAction && (
            <Button
              onClick={secondaryAction.onClick}
              variant="outline"
            >
              {secondaryAction.label}
            </Button>
          )}
        </div>
      )}
    </div>
  )
}

// Preset variants for common empty states
export function NoModelsEmptyState({
  onAddModel,
}: {
  onAddModel: () => void
}) {
  return (
    <EmptyState
      icon={<Brain className="h-12 w-12 text-muted-foreground" />}
      title="No Models Connected"
      description="Connect your first ML model to start monitoring drift and performance in real-time."
      action={{
        label: "Add Model",
        onClick: onAddModel,
      }}
    />
  )
}

export function NoAlertsEmptyState() {
  return (
    <EmptyState
      icon={<AlertTriangle className="h-12 w-12 text-muted-foreground" />}
      title="No Active Alerts"
      description="All your models are performing within expected thresholds. You'll be notified when issues arise."
    />
  )
}

export function NoDataEmptyState({
  onRefresh,
}: {
  onRefresh?: () => void
}) {
  return (
    <EmptyState
      icon={<BarChart3 className="h-12 w-12 text-muted-foreground" />}
      title="No Data Available"
      description="We haven't received any predictions yet. Data will appear here once your model starts processing requests."
      action={onRefresh ? {
        label: "Refresh",
        onClick: onRefresh,
        variant: "outline",
      } : undefined}
    />
  )
}

export function NoDriftEmptyState() {
  return (
    <EmptyState
      icon={<Activity className="h-12 w-12 text-muted-foreground" />}
      title="No Drift Detected"
      description="Your model's data distribution is stable. We'll alert you if significant drift is detected."
    />
  )
}

export function LoadingErrorEmptyState({
  onRetry,
}: {
  onRetry: () => void
}) {
  return (
    <EmptyState
      icon={<AlertTriangle className="h-12 w-12 text-danger" />}
      title="Failed to Load Data"
      description="We couldn't retrieve the latest data. Please check your connection and try again."
      action={{
        label: "Retry",
        onClick: onRetry,
        variant: "outline",
      }}
    />
  )
}
