"use client"

import * as React from "react"
import { cn } from "@/lib/utils"
import { CheckCircle2, AlertTriangle, XCircle } from "lucide-react"

interface DriftIndicatorProps {
  label: string
  value: number // 0-1 or 0-100
  threshold?: {
    warning: number
    critical: number
  }
  showValue?: boolean
  showIcon?: boolean
  size?: "sm" | "md" | "lg"
  className?: string
  inverse?: boolean // If true, lower is better (e.g., latency)
}

export function DriftIndicator({
  label,
  value,
  threshold,
  showValue = true,
  showIcon = true,
  size = "md",
  className,
  inverse = false,
}: DriftIndicatorProps) {
  // Normalize value to 0-1 range
  const normalizedValue = value > 1 ? value / 100 : value
  const percentage = Math.min(Math.max(normalizedValue * 100, 0), 100)

  // Determine status based on thresholds
  const getStatus = () => {
    if (!threshold) return "neutral"
    
    const { warning, critical } = threshold
    const normalizedWarning = warning > 1 ? warning / 100 : warning
    const normalizedCritical = critical > 1 ? critical / 100 : critical

    if (inverse) {
      // For inverse metrics (latency), lower is better
      if (normalizedValue < normalizedWarning) return "success"
      if (normalizedValue < normalizedCritical) return "warning"
      return "danger"
    }

    // For normal metrics, higher is better
    if (normalizedValue >= normalizedCritical) return "success"
    if (normalizedValue >= normalizedWarning) return "warning"
    return "danger"
  }

  const status = getStatus()

  // Get color classes based on status
  const getColorClasses = () => {
    switch (status) {
      case "success":
        return {
          bg: "bg-success",
          text: "text-success",
          icon: "text-success",
        }
      case "warning":
        return {
          bg: "bg-warning",
          text: "text-warning",
          icon: "text-warning",
        }
      case "danger":
        return {
          bg: "bg-danger",
          text: "text-danger",
          icon: "text-danger",
        }
      default:
        return {
          bg: "bg-primary-500",
          text: "text-primary-500",
          icon: "text-primary-500",
        }
    }
  }

  const colors = getColorClasses()

  // Get status icon
  const getStatusIcon = () => {
    if (!showIcon || !threshold) return null

    switch (status) {
      case "success":
        return <CheckCircle2 className={cn("h-4 w-4", colors.icon)} aria-label="Good" />
      case "warning":
        return <AlertTriangle className={cn("h-4 w-4", colors.icon)} aria-label="Warning" />
      case "danger":
        return <XCircle className={cn("h-4 w-4", colors.icon)} aria-label="Critical" />
      default:
        return null
    }
  }

  // Get accessible status text
  const getStatusText = () => {
    if (!threshold) return "Normal"
    
    switch (status) {
      case "success":
        return "Good"
      case "warning":
        return "Warning"
      case "danger":
        return "Critical"
      default:
        return "Normal"
    }
  }

  // Size classes
  const sizeClasses = {
    sm: {
      container: "gap-1.5",
      label: "text-xs",
      value: "text-sm font-semibold",
      indicator: "h-1.5",
      icon: "h-3 w-3",
    },
    md: {
      container: "gap-2",
      label: "text-sm",
      value: "text-base font-semibold",
      indicator: "h-2",
      icon: "h-4 w-4",
    },
    lg: {
      container: "gap-2.5",
      label: "text-base",
      value: "text-lg font-bold",
      indicator: "h-3",
      icon: "h-5 w-5",
    },
  }

  const sizeClass = sizeClasses[size]

  return (
    <div className={cn("flex flex-col", sizeClass.container, className)}>
      {/* Label and Value Row */}
      <div className="flex items-center justify-between">
        <span className={cn("text-muted-foreground font-medium", sizeClass.label)}>
          {label}
        </span>
        <div className="flex items-center gap-1.5">
          {showValue && (
            <span className={cn(sizeClass.value, colors.text)}>
              {percentage.toFixed(1)}%
            </span>
          )}
          {getStatusIcon()}
        </div>
      </div>

      {/* Pill-shaped Progress Bar */}
      <div
        className={cn(
          "w-full rounded-full bg-neutral-200 overflow-hidden",
          sizeClass.indicator
        )}
        role="progressbar"
        aria-valuenow={percentage}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={`${label}: ${percentage.toFixed(1)}% - ${getStatusText()}`}
      >
        <div
          className={cn(
            "h-full rounded-full transition-all duration-300 ease-out",
            colors.bg
          )}
          style={{ width: `${percentage}%` }}
        />
      </div>

      {/* Screen reader status text */}
      <span className="sr-only">{getStatusText()}</span>
    </div>
  )
}

// Preset variants for common use cases
export function ConfidenceIndicator({
  value,
  label = "Confidence",
  ...props
}: Omit<DriftIndicatorProps, "label"> & { label?: string }) {
  return (
    <DriftIndicator
      label={label}
      value={value}
      threshold={{ warning: 0.7, critical: 0.85 }}
      {...props}
    />
  )
}

export function DriftScoreIndicator({
  value,
  label = "Drift Score",
  ...props
}: Omit<DriftIndicatorProps, "label"> & { label?: string }) {
  return (
    <DriftIndicator
      label={label}
      value={value}
      threshold={{ warning: 0.3, critical: 0.6 }}
      inverse
      {...props}
    />
  )
}

export function AccuracyIndicator({
  value,
  label = "Accuracy",
  ...props
}: Omit<DriftIndicatorProps, "label"> & { label?: string }) {
  return (
    <DriftIndicator
      label={label}
      value={value}
      threshold={{ warning: 0.7, critical: 0.85 }}
      {...props}
    />
  )
}
