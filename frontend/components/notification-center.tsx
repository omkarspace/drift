"use client"

import { useState, useEffect } from "react"
import { 
  Bell, 
  X, 
  Check, 
  CheckCheck, 
  Trash2, 
  AlertTriangle,
  TrendingDown,
  RefreshCw,
  Brain,
  Info
} from "lucide-react"

interface Notification {
  id: string
  type: string
  title: string
  message: string
  severity: string
  created_at: string
  read: boolean
  action_url?: string
}

const mockNotifications: Notification[] = [
  { id: "1", type: "drift_detected", title: "High Drift Detected", message: "Churn Prediction v2 drift score exceeded 0.3 threshold", severity: "warning", created_at: "2024-01-20T10:30:00Z", read: false },
  { id: "2", type: "retraining_complete", title: "Model Retrained", message: "Fraud Detector retraining completed successfully", severity: "success", created_at: "2024-01-20T09:15:00Z", read: false },
  { id: "3", type: "alert_triggered", title: "Alert Triggered", message: "Accuracy dropped below 85% threshold", severity: "info", created_at: "2024-01-20T08:00:00Z", read: true },
  { id: "4", type: "model_degraded", title: "Model Performance Degraded", message: "Latency P99 exceeded 500ms for 10 minutes", severity: "critical", created_at: "2024-01-19T22:00:00Z", read: true },
]

export default function NotificationCenter({ 
  isOpen, 
  onClose 
}: { 
  isOpen: boolean
  onClose: () => void 
}) {
  const [notifications, setNotifications] = useState(mockNotifications)
  const [filter, setFilter] = useState<"all" | "unread">("all")

  const filteredNotifications = filter === "unread" 
    ? notifications.filter(n => !n.read)
    : notifications

  const unreadCount = notifications.filter(n => !n.read).length

  const markAsRead = (id: string) => {
    setNotifications(notifications.map(n => 
      n.id === id ? { ...n, read: true } : n
    ))
  }

  const markAllAsRead = () => {
    setNotifications(notifications.map(n => ({ ...n, read: true })))
  }

  const deleteNotification = (id: string) => {
    setNotifications(notifications.filter(n => n.id !== id))
  }

  const getIcon = (type: string) => {
    switch(type) {
      case "drift_detected": return <TrendingDown className="h-4 w-4" />
      case "model_degraded": return <AlertTriangle className="h-4 w-4" />
      case "retraining_complete": return <RefreshCw className="h-4 w-4" />
      case "new_model": return <Brain className="h-4 w-4" />
      default: return <Info className="h-4 w-4" />
    }
  }

  const getSeverityColor = (severity: string) => {
    switch(severity) {
      case "critical": return "text-destructive bg-destructive/20"
      case "warning": return "text-muted-foreground bg-secondary"
      case "success": return "text-foreground bg-secondary"
      default: return "text-muted-foreground bg-muted"
    }
  }

  const formatTime = (dateStr: string) => {
    const date = new Date(dateStr)
    const now = new Date()
    const diff = now.getTime() - date.getTime()
    const hours = Math.floor(diff / (1000 * 60 * 60))
    const days = Math.floor(hours / 24)
    
    if (days > 0) return `${days}d ago`
    if (hours > 0) return `${hours}h ago`
    return "Just now"
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-background/50" onClick={onClose} />
      
      {/* Panel */}
      <div className="relative w-full max-w-md bg-card border-l border-border h-full flex flex-col">
        {/* Header */}
        <div className="p-4 border-b border-border flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Bell className="h-5 w-5" />
            <h2 className="font-semibold">Notifications</h2>
            {unreadCount > 0 && (
              <span className="px-2 py-0.5 bg-primary text-background text-xs rounded-full">
                {unreadCount}
              </span>
            )}
          </div>
          <button onClick={onClose} className="p-2 hover:bg-muted rounded-lg">
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Filters */}
        <div className="p-4 border-b border-border flex items-center gap-2">
          <button
            onClick={() => setFilter("all")}
            className={`px-3 py-1 rounded-full text-sm ${
              filter === "all" 
                ? "bg-primary text-background" 
                : "bg-muted hover:bg-muted/80"
            }`}
          >
            All
          </button>
          <button
            onClick={() => setFilter("unread")}
            className={`px-3 py-1 rounded-full text-sm ${
              filter === "unread" 
                ? "bg-primary text-background" 
                : "bg-muted hover:bg-muted/80"
            }`}
          >
            Unread
          </button>
          <div className="flex-1" />
          <button 
            onClick={markAllAsRead}
            className="text-sm text-muted-foreground hover:underline"
          >
            Mark all read
          </button>
        </div>

        {/* Notifications List */}
        <div className="flex-1 overflow-y-auto">
          {filteredNotifications.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <Bell className="h-8 w-8 mx-auto mb-2 opacity-50" />
              <p>No notifications</p>
            </div>
          ) : (
            <div className="divide-y divide-border">
              {filteredNotifications.map((notif) => (
                <div 
                  key={notif.id}
                  className={`p-4 hover:bg-muted/30 transition-colors ${
                    !notif.read ? "bg-muted/20" : ""
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div className={`p-2 rounded-lg ${getSeverityColor(notif.severity)}`}>
                      {getIcon(notif.type)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <h3 className="font-medium truncate">{notif.title}</h3>
                        {!notif.read && (
                          <div className="h-2 w-2 rounded-full bg-primary" />
                        )}
                      </div>
                      <p className="text-sm text-muted-foreground mt-1 line-clamp-2">
                        {notif.message}
                      </p>
                      <div className="flex items-center justify-between mt-2">
                        <span className="text-xs text-muted-foreground">
                          {formatTime(notif.created_at)}
                        </span>
                        <div className="flex gap-1">
                          {!notif.read && (
                            <button 
                              onClick={() => markAsRead(notif.id)}
                              className="p-1 hover:bg-muted rounded"
                              title="Mark as read"
                            >
                              <Check className="h-3 w-3" />
                            </button>
                          )}
                          <button 
                            onClick={() => deleteNotification(notif.id)}
                            className="p-1 hover:bg-muted rounded text-destructive"
                            title="Delete"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}