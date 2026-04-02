"use client"

import { useState, useEffect } from "react"
import { Bell, X, AlertTriangle, CheckCircle, Info, TrendingUp, TrendingDown } from "lucide-react"
import { cn } from "@/lib/utils"

export interface Notification {
  id: string
  type: "warning" | "success" | "info" | "error"
  title: string
  message: string
  timestamp: Date
  read: boolean
}

interface NotificationCenterProps {
  isOpen: boolean
  onClose: () => void
}

// Sample notifications for demo
const sampleNotifications: Notification[] = [
  {
    id: "1",
    type: "warning",
    title: "High Data Drift Detected",
    message: "Data drift exceeded threshold (0.35) for model 'iris-classifier'",
    timestamp: new Date(Date.now() - 1000 * 60 * 5),
    read: false,
  },
  {
    id: "2",
    type: "success",
    title: "Model Accuracy Improved",
    message: "Model accuracy increased from 92% to 95%",
    timestamp: new Date(Date.now() - 1000 * 60 * 30),
    read: false,
  },
  {
    id: "3",
    type: "info",
    title: "New Prediction Received",
    message: "500 predictions processed in the last hour",
    timestamp: new Date(Date.now() - 1000 * 60 * 60),
    read: true,
  },
  {
    id: "4",
    type: "error",
    title: "Low Model Recall",
    message: "Model recall dropped below threshold (0.65)",
    timestamp: new Date(Date.now() - 1000 * 60 * 120),
    read: true,
  },
]

export function NotificationCenter({ isOpen, onClose }: NotificationCenterProps) {
  const [notifications, setNotifications] = useState<Notification[]>(sampleNotifications)
  const [filter, setFilter] = useState<"all" | "unread">("all")

  const filteredNotifications = filter === "unread" 
    ? notifications.filter(n => !n.read)
    : notifications

  const unreadCount = notifications.filter(n => !n.read).length

  const markAsRead = (id: string) => {
    setNotifications(prev => 
      prev.map(n => n.id === id ? { ...n, read: true } : n)
    )
  }

  const markAllAsRead = () => {
    setNotifications(prev => prev.map(n => ({ ...n, read: true })))
  }

  const clearNotification = (id: string) => {
    setNotifications(prev => prev.filter(n => n.id !== id))
  }

  const getIcon = (type: Notification["type"]) => {
    switch (type) {
      case "warning":
        return <AlertTriangle className="h-4 w-4 text-yellow-500" />
      case "success":
        return <CheckCircle className="h-4 w-4 text-green-500" />
      case "error":
        return <AlertTriangle className="h-4 w-4 text-red-500" />
      case "info":
        return <Info className="h-4 w-4 text-blue-500" />
    }
  }

  const formatTime = (date: Date) => {
    const now = new Date()
    const diff = now.getTime() - date.getTime()
    const minutes = Math.floor(diff / 60000)
    const hours = Math.floor(diff / 3600000)
    
    if (minutes < 1) return "Just now"
    if (minutes < 60) return `${minutes}m ago`
    if (hours < 24) return `${hours}h ago`
    return date.toLocaleDateString()
  }

  if (!isOpen) return null

  return (
    <div className="fixed top-16 right-4 z-50 w-80 sm:w-96">
      <div className="bg-card rounded-lg shadow-lg border border-border overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b bg-muted/30">
          <div className="flex items-center gap-2">
            <Bell className="h-4 w-4" />
            <span className="font-semibold">Notifications</span>
            {unreadCount > 0 && (
              <span className="bg-destructive text-destructive-foreground text-xs px-2 py-0.5 rounded-full">
                {unreadCount}
              </span>
            )}
          </div>
          <button
            onClick={onClose}
            aria-label="Close notifications"
            className="p-1 min-w-[44px] min-h-[44px] flex items-center justify-center hover:bg-muted rounded"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Filter Tabs */}
        <div className="flex border-b" role="tablist">
          <button
            onClick={() => setFilter("all")}
            role="tab"
            aria-selected={filter === "all"}
            className={cn(
              "flex-1 px-4 py-3 min-h-[44px] text-sm font-medium",
              filter === "all" 
                ? "border-b-2 border-primary text-primary" 
                : "text-muted-foreground hover:bg-muted"
            )}
          >
            All
          </button>
          <button
            onClick={() => setFilter("unread")}
            role="tab"
            aria-selected={filter === "unread"}
            className={cn(
              "flex-1 px-4 py-3 min-h-[44px] text-sm font-medium",
              filter === "unread" 
                ? "border-b-2 border-primary text-primary" 
                : "text-muted-foreground hover:bg-muted"
            )}
          >
            Unread ({unreadCount})
          </button>
        </div>

        {/* Notifications List */}
        <div className="max-h-96 overflow-y-auto">
          {filteredNotifications.length === 0 ? (
            <div className="px-4 py-8 text-center text-muted-foreground">
              <Bell className="h-8 w-8 mx-auto mb-2 opacity-50" />
              <p>No notifications</p>
            </div>
          ) : (
            <div className="divide-y">
              {filteredNotifications.map((notification) => (
                <div
                  key={notification.id}
                  className={cn(
                    "px-4 py-3 hover:bg-muted/50 cursor-pointer transition-colors",
                    !notification.read && "bg-primary/5"
                  )}
                  onClick={() => markAsRead(notification.id)}
                >
                  <div className="flex items-start gap-3">
                    <div className="mt-0.5">{getIcon(notification.type)}</div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <p className="font-medium text-sm truncate">{notification.title}</p>
                        <button
                          onClick={(e) => {
                            e.stopPropagation()
                            clearNotification(notification.id)
                          }}
                          className="p-1 hover:bg-muted rounded shrink-0"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </div>
                      <p className="text-xs text-muted-foreground line-clamp-2 mt-0.5">
                        {notification.message}
                      </p>
                      <p className="text-xs text-muted-foreground mt-1">
                        {formatTime(notification.timestamp)}
                      </p>
                    </div>
                    {!notification.read && (
                      <div className="w-2 h-2 bg-primary rounded-full shrink-0 mt-1.5" />
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        {notifications.length > 0 && (
          <div className="px-4 py-2 border-t bg-muted/30">
            <button
              onClick={markAllAsRead}
              className="text-xs text-primary hover:underline"
            >
              Mark all as read
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
