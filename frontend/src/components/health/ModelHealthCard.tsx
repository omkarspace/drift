"use client"

import { useEffect, useState } from "react"
import { CheckCircle, AlertTriangle, XCircle, TrendingUp, TrendingDown, Minus, Activity, Clock, Zap } from "lucide-react"
import { api, type SimpleModelHealthResponse } from "@/lib/api"

interface ModelHealthCardProps {
  model: SimpleModelHealthResponse
}

export function ModelHealthCard({ model }: ModelHealthCardProps) {
  const getStatusColor = (color: string) => {
    switch (color) {
      case "green": return "text-green-500 bg-green-500/10 border-green-500/30"
      case "yellow": return "text-yellow-500 bg-yellow-500/10 border-yellow-500/30"
      case "orange": return "text-orange-500 bg-orange-500/10 border-orange-500/30"
      case "red": return "text-red-500 bg-red-500/10 border-red-500/30"
      default: return "text-gray-500 bg-gray-500/10 border-gray-500/30"
    }
  }

  const getStatusIcon = (color: string) => {
    switch (color) {
      case "green": return <CheckCircle className="h-5 w-5" />
      case "yellow": return <AlertTriangle className="h-5 w-5" />
      case "orange": 
      case "red": return <XCircle className="h-5 w-5" />
      default: return <Activity className="h-5 w-5" />
    }
  }

  const getTrendIcon = (trend: string) => {
    switch (trend) {
      case "improving": return <TrendingUp className="h-4 w-4 text-green-500" />
      case "degrading": return <TrendingDown className="h-4 w-4 text-red-500" />
      default: return <Minus className="h-4 w-4 text-muted-foreground" />
    }
  }

  const circumference = 2 * Math.PI * 45
  const strokeDashoffset = circumference - (model.health_score / 100) * circumference

  return (
    <div className={`rounded-xl border p-6 ${getStatusColor(model.status_color)}`}>
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-background/50">
            {getStatusIcon(model.status_color)}
          </div>
          <div>
            <h3 className="font-semibold text-lg">{model.model_name}</h3>
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <span>Health score: {model.health_score}</span>
              {getTrendIcon(model.trend)}
            </div>
          </div>
        </div>
        
        <div className="relative w-20 h-20">
          <svg className="w-20 h-20 transform -rotate-90">
            <circle
              cx="40"
              cy="40"
              r="45"
              stroke="currentColor"
              strokeWidth="8"
              fill="none"
              className="text-muted/20"
            />
            <circle
              cx="40"
              cy="40"
              r="45"
              stroke="currentColor"
              strokeWidth="8"
              fill="none"
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              strokeLinecap="round"
              className={
                model.status_color === "green" ? "text-green-500" :
                model.status_color === "yellow" ? "text-yellow-500" :
                model.status_color === "orange" ? "text-orange-500" :
                "text-red-500"
              }
            />
          </svg>
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="text-2xl font-bold">{model.health_score}</span>
          </div>
        </div>
      </div>

      <p className="text-sm mb-4">{model.status_message}</p>

      <div className="grid grid-cols-3 gap-4 mb-4">
        <div className="text-center p-3 rounded-lg bg-background/50">
          <p className="text-xs text-muted-foreground mb-1">Accuracy</p>
          <p className="font-semibold">{model.metrics.accuracy}</p>
        </div>
        <div className="text-center p-3 rounded-lg bg-background/50">
          <p className="text-xs text-muted-foreground mb-1">Drift</p>
          <p className="font-semibold">{model.metrics.drift}</p>
        </div>
        <div className="text-center p-3 rounded-lg bg-background/50">
          <p className="text-xs text-muted-foreground mb-1">Predictions</p>
          <p className="font-semibold">{model.metrics.predictions_today.toLocaleString()}</p>
        </div>
      </div>

      <div className="flex gap-2">
        <button className="flex-1 py-2 px-4 text-sm font-medium rounded-lg bg-background/50 hover:bg-background transition-colors">
          View Details
        </button>
        <button className="flex-1 py-2 px-4 text-sm font-medium rounded-lg bg-background/50 hover:bg-background transition-colors">
          See Alerts
        </button>
      </div>
    </div>
  )
}