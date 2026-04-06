"use client"

import { useEffect, useState } from "react"
import { CheckCircle, AlertTriangle, XCircle, Clock, Activity, Bell } from "lucide-react"
import { api, type PlatformHealthResponse } from "@/lib/api"

interface PlatformHealthHeaderProps {
  health: PlatformHealthResponse
}

export function PlatformHealthHeader({ health }: PlatformHealthHeaderProps) {
  const getStatusConfig = (status: string) => {
    switch (status) {
      case "good":
        return {
          icon: CheckCircle,
          color: "text-green-500",
          bg: "bg-green-500/10",
          label: "GOOD",
        }
      case "warning":
        return {
          icon: AlertTriangle,
          color: "text-yellow-500",
          bg: "bg-yellow-500/10",
          label: "WARNING",
        }
      case "critical":
        return {
          icon: XCircle,
          color: "text-red-500",
          bg: "bg-red-500/10",
          label: "CRITICAL",
        }
      default:
        return {
          icon: CheckCircle,
          color: "text-gray-500",
          bg: "bg-gray-500/10",
          label: "UNKNOWN",
        }
    }
  }

  const config = getStatusConfig(health.overall_status)
  const StatusIcon = config.icon

  return (
    <div className="rounded-xl border p-6 bg-card">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className={`p-3 rounded-xl ${config.bg}`}>
            <StatusIcon className={`h-8 w-8 ${config.color}`} />
          </div>
          <div>
            <h2 className="text-2xl font-bold">Overall Platform Health: {config.label}</h2>
            <p className="text-sm text-muted-foreground">
              Last updated: {new Date(health.last_updated).toLocaleTimeString()}
            </p>
          </div>
        </div>

        <div className="flex gap-6">
          <div className="flex items-center gap-2">
            <Activity className="h-5 w-5 text-muted-foreground" />
            <span className="text-sm">
              <span className="font-semibold">{health.models_count}</span> models monitored
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Bell className={`h-5 w-5 ${health.active_alerts > 0 ? 'text-yellow-500' : 'text-muted-foreground'}`} />
            <span className="text-sm">
              <span className="font-semibold">{health.active_alerts}</span> active alerts
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Clock className="h-5 w-5 text-muted-foreground" />
            <span className="text-sm">
              <span className="font-semibold">{health.uptime_today}%</span> uptime today
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}