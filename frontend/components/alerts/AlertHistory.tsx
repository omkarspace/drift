"use client"

import { useState } from "react"
import { 
  Bell, 
  Search, 
  Clock, 
  CheckCircle, 
  AlertTriangle, 
  XCircle,
  Info,
  ChevronRight,
  Download,
  Loader2
} from "lucide-react"
import { cn } from "@/lib/utils"

export interface AlertHistoryItem {
  id: string
  type: "warning" | "critical" | "info" | "success"
  title: string
  message: string
  timestamp: Date
  modelId: string
  modelName: string
  metric: string
  value: number
  threshold: number
  acknowledged: boolean
  acknowledgedBy?: string
  acknowledgedAt?: Date
  actionTaken?: string
}

interface AlertHistoryProps {
  className?: string
}

const severityConfig = {
  critical: {
    icon: XCircle,
    color: "text-red-500",
    bgColor: "bg-red-500/10",
    borderColor: "border-red-500/30"
  },
  warning: {
    icon: AlertTriangle,
    color: "text-yellow-500",
    bgColor: "bg-yellow-500/10",
    borderColor: "border-yellow-500/30"
  },
  info: {
    icon: Info,
    color: "text-blue-500",
    bgColor: "bg-blue-500/10",
    borderColor: "border-blue-500/30"
  },
  success: {
    icon: CheckCircle,
    color: "text-green-500",
    bgColor: "bg-green-500/10",
    borderColor: "border-green-500/30"
  }
}

export function AlertHistory({ className }: AlertHistoryProps) {
  const [searchQuery, setSearchQuery] = useState("")
  const [severityFilter, setSeverityFilter] = useState<string>("all")

  const formatTimeAgo = (date: Date) => {
    const seconds = Math.floor((new Date().getTime() - date.getTime()) / 1000)
    if (seconds < 60) return "Just now"
    const minutes = Math.floor(seconds / 60)
    if (minutes < 60) return `${minutes}m ago`
    const hours = Math.floor(minutes / 60)
    if (hours < 24) return `${hours}h ago`
    const days = Math.floor(hours / 24)
    return `${days}d ago`
  }

  return (
    <div className={cn("flex h-full gap-4", className)}>
      <div className="flex-1 flex flex-col bg-card rounded-xl border border-border/50 overflow-hidden">
        <div className="p-4 border-b border-border/50">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Bell className="w-5 h-5 text-muted-foreground" />
              <h2 className="text-lg font-semibold text-foreground">
                Alert History
              </h2>
            </div>
            <button className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors">
              <Download className="w-4 h-4 text-slate-500" />
            </button>
          </div>

          <div className="relative mb-3">
            <label htmlFor="alert-search" className="sr-only">Search alerts</label>
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <input
              id="alert-search"
              type="text"
              placeholder="Search alerts..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 text-sm bg-muted/50 border border-border/50 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
            />
          </div>

          <div className="flex gap-2 flex-wrap">
            <select
              value={severityFilter}
              onChange={(e) => setSeverityFilter(e.target.value)}
              className="px-3 py-1.5 text-xs bg-muted/50 border border-border/50 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
            >
              <option value="all">All Severity</option>
              <option value="critical">Critical</option>
              <option value="warning">Warning</option>
              <option value="info">Info</option>
            </select>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto">
          <div className="flex flex-col items-center justify-center h-full text-muted-foreground">
            <Bell className="w-12 h-12 mb-2 opacity-50" />
            <p>No alerts found</p>
          </div>
        </div>
      </div>
    </div>
  )
}