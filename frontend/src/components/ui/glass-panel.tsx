"use client"

import * as React from "react"
import { cn } from "@/lib/utils"

interface GlassPanelProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: "dark" | "light"
  intensity?: "subtle" | "medium" | "strong"
  children: React.ReactNode
}

export function GlassPanel({
  variant = "dark",
  intensity = "medium",
  className,
  children,
  ...props
}: GlassPanelProps) {
  const intensityClasses = {
    subtle: {
      dark: "bg-neutral-200/50 backdrop-blur-sm",
      light: "bg-neutral-100/50 backdrop-blur-sm",
    },
    medium: {
      dark: "bg-neutral-200/70 backdrop-blur-md",
      light: "bg-neutral-100/70 backdrop-blur-md",
    },
    strong: {
      dark: "bg-neutral-200/85 backdrop-blur-xl",
      light: "bg-neutral-100/85 backdrop-blur-xl",
    },
  }

  const borderClasses = {
    dark: "border-neutral-300/50",
    light: "border-neutral-200/50",
  }

  const shadowClasses = {
    dark: "shadow-[inset_0_1px_0_0_hsl(var(--neutral-300)/0.3),0_8px_32px_rgba(0,0,0,0.3)]",
    light: "shadow-[inset_0_1px_0_0_hsl(var(--neutral-200)/0.3),0_8px_32px_rgba(0,0,0,0.1)]",
  }

  return (
    <div
      className={cn(
        "rounded-xl border",
        intensityClasses[intensity][variant],
        borderClasses[variant],
        shadowClasses[variant],
        className
      )}
      {...props}
    >
      {children}
    </div>
  )
}

// Preset variants for common use cases
export function GlassModal({
  className,
  children,
  ...props
}: Omit<GlassPanelProps, "variant" | "intensity">) {
  return (
    <GlassPanel
      variant="dark"
      intensity="strong"
      className={cn("p-6", className)}
      {...props}
    >
      {children}
    </GlassPanel>
  )
}

export function GlassCard({
  className,
  children,
  ...props
}: Omit<GlassPanelProps, "variant" | "intensity">) {
  return (
    <GlassPanel
      variant="dark"
      intensity="medium"
      className={cn("p-4", className)}
      {...props}
    >
      {children}
    </GlassPanel>
  )
}

export function GlassDropdown({
  className,
  children,
  ...props
}: Omit<GlassPanelProps, "variant" | "intensity">) {
  return (
    <GlassPanel
      variant="dark"
      intensity="strong"
      className={cn("p-2", className)}
      {...props}
    >
      {children}
    </GlassPanel>
  )
}
