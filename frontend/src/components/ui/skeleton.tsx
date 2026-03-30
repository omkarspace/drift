"use client"

import * as React from "react"
import { cn } from "@/lib/utils"

interface SkeletonProps {
  height?: number | string
  width?: string
  className?: string
}

export function Skeleton({ height = 40, width = "100%", className }: SkeletonProps) {
  return (
    <div
      aria-label="Loading"
      role="status"
      className={cn("rounded-md bg-muted animate-pulse", className)}
      style={{ height, width }}
    />
  )
}
