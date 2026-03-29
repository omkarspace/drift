"use client"

import * as React from "react"
import { cn } from "@/lib/utils"

interface DeviceFrameProps {
  type?: "macbook" | "monitor" | "phone" | "tablet"
  children: React.ReactNode
  className?: string
}

export function DeviceFrame({
  type = "macbook",
  children,
  className,
}: DeviceFrameProps) {
  const frames = {
    macbook: (
      <div className={cn("relative", className)}>
        {/* MacBook Frame */}
        <div className="bg-gray-800 rounded-t-xl p-2">
          <div className="flex gap-1.5">
            <div className="w-3 h-3 rounded-full bg-red-500" />
            <div className="w-3 h-3 rounded-full bg-yellow-500" />
            <div className="w-3 h-3 rounded-full bg-green-500" />
          </div>
        </div>
        {/* Screen Content */}
        <div className="bg-card border-x border-b rounded-b-xl overflow-hidden">
          {children}
        </div>
        {/* MacBook Base */}
        <div className="h-2 bg-gray-700 rounded-b-lg mx-auto w-1/2" />
      </div>
    ),
    monitor: (
      <div className={cn("relative", className)}>
        {/* Monitor Frame */}
        <div className="bg-gray-800 rounded-t-xl p-3">
          <div className="flex items-center justify-center gap-2">
            <div className="w-2 h-2 rounded-full bg-gray-600" />
            <div className="w-2 h-2 rounded-full bg-gray-600" />
          </div>
        </div>
        {/* Screen Content */}
        <div className="bg-card border-x border-b rounded-b-xl overflow-hidden">
          {children}
        </div>
        {/* Monitor Stand */}
        <div className="flex justify-center">
          <div className="w-8 h-4 bg-gray-700 rounded-b-lg" />
        </div>
        <div className="flex justify-center">
          <div className="w-16 h-2 bg-gray-600 rounded-b-lg" />
        </div>
      </div>
    ),
    phone: (
      <div className={cn("relative", className)}>
        {/* Phone Frame */}
        <div className="bg-gray-800 rounded-3xl p-2">
          {/* Notch */}
          <div className="flex justify-center mb-2">
            <div className="w-20 h-6 bg-gray-900 rounded-full" />
          </div>
          {/* Screen Content */}
          <div className="bg-card rounded-2xl overflow-hidden">
            {children}
          </div>
          {/* Home Indicator */}
          <div className="flex justify-center mt-2">
            <div className="w-32 h-1 bg-gray-600 rounded-full" />
          </div>
        </div>
      </div>
    ),
    tablet: (
      <div className={cn("relative", className)}>
        {/* Tablet Frame */}
        <div className="bg-gray-800 rounded-2xl p-3">
          {/* Camera */}
          <div className="flex justify-center mb-3">
            <div className="w-3 h-3 rounded-full bg-gray-900" />
          </div>
          {/* Screen Content */}
          <div className="bg-card rounded-xl overflow-hidden">
            {children}
          </div>
          {/* Home Button */}
          <div className="flex justify-center mt-3">
            <div className="w-10 h-10 rounded-full bg-gray-700 border-2 border-gray-600" />
          </div>
        </div>
      </div>
    ),
  }

  return frames[type]
}

// Preset variants for common use cases
export function MacBookFrame({
  children,
  className,
}: {
  children: React.ReactNode
  className?: string
}) {
  return (
    <DeviceFrame type="macbook" className={className}>
      {children}
    </DeviceFrame>
  )
}

export function MonitorFrame({
  children,
  className,
}: {
  children: React.ReactNode
  className?: string
}) {
  return (
    <DeviceFrame type="monitor" className={className}>
      {children}
    </DeviceFrame>
  )
}

export function PhoneFrame({
  children,
  className,
}: {
  children: React.ReactNode
  className?: string
}) {
  return (
    <DeviceFrame type="phone" className={className}>
      {children}
    </DeviceFrame>
  )
}

export function TabletFrame({
  children,
  className,
}: {
  children: React.ReactNode
  className?: string
}) {
  return (
    <DeviceFrame type="tablet" className={className}>
      {children}
    </DeviceFrame>
  )
}
