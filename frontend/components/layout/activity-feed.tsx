"use client"

import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet"
import { Bell, Activity, Clock, ShieldAlert, Cpu, Zap } from "lucide-react"
import { Badge } from "@/components/ui/badge"

const activities = [
  {
    id: 1,
    type: "drift",
    title: "Data Drift Detected",
    description: "Feature 'request_count' in iris-classifier drifted significantly (PSI: 0.24)",
    time: "12m ago",
    status: "critical",
    icon: Activity
  },
  {
    id: 2,
    type: "system",
    title: "New API Key Generated",
    description: "API Key 'Production SDK' was created by admin@drift.app",
    time: "2h ago",
    status: "info",
    icon: ShieldAlert
  },
  {
    id: 3,
    type: "model",
    title: "Model Retrained",
    description: "churn-prediction house-prices-v2 was updated to version 1.4.2",
    time: "5h ago",
    status: "success",
    icon: Cpu
  },
  {
    id: 4,
    type: "alert",
    title: "Alert Resolved",
    description: "P99 Latency anomaly on LLM-gateway has returned to normal ranges",
    time: "1d ago",
    status: "success",
    icon: Zap
  }
]

export function ActivityFeed() {
  return (
    <Sheet>
      <SheetTrigger asChild>
        <button className="relative text-muted-foreground hover:text-foreground transition-colors p-2 rounded-lg hover:bg-muted/50">
          <Bell className="w-5 h-5" />
          <span className="absolute top-2 right-2 flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-primary"></span>
          </span>
        </button>
      </SheetTrigger>
      <SheetContent className="w-[400px] sm:w-[450px] p-0 border-l border-border/40 bg-background/95 backdrop-blur-md">
        <SheetHeader className="p-6 border-b border-border/20">
          <SheetTitle className="flex items-center gap-2 text-xl font-black tracking-tight">
            <span className="p-1.5 rounded-lg bg-primary/10 text-primary">
               <Activity className="w-5 h-5" />
            </span>
            Activity Feed
          </SheetTitle>
        </SheetHeader>
        
        <div className="flex flex-col h-[calc(100vh-80px)] overflow-y-auto">
          <div className="p-4 space-y-1">
            {activities.map((activity) => {
              const Icon = activity.icon
              return (
                <div key={activity.id} className="group relative p-4 rounded-2xl hover:bg-muted/30 transition-all border border-transparent hover:border-border/20 cursor-default">
                  <div className="flex gap-4">
                    <div className={`mt-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-border/20 shadow-sm transition-transform group-hover:scale-110 ${
                      activity.status === 'critical' ? 'bg-red-500/10 text-red-500' : 
                      activity.status === 'success' ? 'bg-emerald-500/10 text-emerald-500' : 
                      'bg-blue-500/10 text-blue-500'
                    }`}>
                      <Icon className="h-4 w-4" />
                    </div>
                    <div className="space-y-1 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-bold leading-none">{activity.title}</p>
                        <span className="flex items-center gap-1 text-[10px] text-muted-foreground whitespace-nowrap">
                          <Clock className="w-3 h-3" />
                          {activity.time}
                        </span>
                      </div>
                      <p className="text-xs text-muted-foreground leading-relaxed line-clamp-2">
                        {activity.description}
                      </p>
                    </div>
                  </div>
                  
                  {/* Subtle hover indicator */}
                  <div className="absolute right-2 bottom-2 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button className="text-[10px] font-bold text-primary hover:underline uppercase tracking-tighter">View Details</button>
                  </div>
                </div>
              )
            })}
          </div>
          
          <div className="mt-auto p-6 border-t border-border/20 bg-muted/10">
            <button className="w-full py-3 rounded-xl bg-primary text-primary-foreground text-xs font-black uppercase tracking-widest shadow-lg hover:shadow-primary/20 transition-all hover:scale-[1.02] active:scale-[0.98]">
               Archive All Notifications
            </button>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  )
}
