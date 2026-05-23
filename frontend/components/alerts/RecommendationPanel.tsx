"use client"

import { useEffect, useState } from "react"
import { Lightbulb, ChevronDown, ChevronRight, Check, ExternalLink } from "lucide-react"

interface RecommendationResponse {
  title: string
  description: string
  category: string
  priority: string
  action_items: string[]
  docs_link?: string
  estimated_impact?: string
}

interface RecommendationPanelProps {
  modelId?: string
}

export function RecommendationPanel({ modelId = "default" }: RecommendationPanelProps) {
  const [recommendations, setRecommendations] = useState<RecommendationResponse[]>([])
  const [expandedItems, setExpandedItems] = useState<Set<number>>(new Set())

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "critical":
        return "bg-red-500/10 text-red-500 border-red-500/30"
      case "high":
        return "bg-orange-500/10 text-muted-foreground border-orange-500/30"
      case "medium":
        return "bg-yellow-500/10 text-yellow-500 border-yellow-500/30"
      default:
        return "bg-gray-500/10 text-gray-500 border-gray-500/30"
    }
  }

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case "retrain":
        return "🔄"
      case "investigate":
        return "🔍"
      case "data_pipeline":
        return "📊"
      case "model_config":
        return "⚙️"
      case "monitor":
        return "👁️"
      default:
        return "📋"
    }
  }

  return (
    <div className="rounded-lg border">
      <div className="p-4 border-b bg-muted/30">
        <div className="flex items-center gap-2">
          <Lightbulb className="h-5 w-5 text-primary" />
          <span className="font-semibold">Recommendations</span>
        </div>
      </div>

      <div className="p-4 text-center text-muted-foreground">
        No recommendations available
      </div>
    </div>
  )
}