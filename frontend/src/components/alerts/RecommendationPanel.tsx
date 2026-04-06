"use client"

import { useEffect, useState } from "react"
import { Lightbulb, ChevronDown, ChevronRight, Check, ExternalLink } from "lucide-react"
import { api, type RecommendationResponse } from "@/lib/api"

interface RecommendationPanelProps {
  modelId?: string
}

export function RecommendationPanel({ modelId = "iris-classifier" }: RecommendationPanelProps) {
  const [recommendations, setRecommendations] = useState<RecommendationResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [expandedItems, setExpandedItems] = useState<Set<number>>(new Set())
  const [completedItems, setCompletedItems] = useState<Set<string>>(new Set())

  useEffect(() => {
    async function fetchRecommendations() {
      try {
        const data = await api.getModelRecommendations(modelId)
        setRecommendations(data)
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load recommendations")
      } finally {
        setLoading(false)
      }
    }

    fetchRecommendations()
  }, [modelId])

  const toggleExpand = (index: number) => {
    const newExpanded = new Set(expandedItems)
    if (newExpanded.has(index)) {
      newExpanded.delete(index)
    } else {
      newExpanded.add(index)
    }
    setExpandedItems(newExpanded)
  }

  const toggleComplete = (title: string) => {
    const newCompleted = new Set(completedItems)
    if (newCompleted.has(title)) {
      newCompleted.delete(title)
    } else {
      newCompleted.add(title)
    }
    setCompletedItems(newCompleted)
  }

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "critical":
        return "bg-red-500/10 text-red-500 border-red-500/30"
      case "high":
        return "bg-orange-500/10 text-orange-500 border-orange-500/30"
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

  if (loading) {
    return (
      <div className="rounded-lg border p-4">
        <div className="animate-pulse space-y-3">
          <div className="h-4 bg-muted rounded w-1/4"></div>
          <div className="h-4 bg-muted rounded w-1/2"></div>
          <div className="h-4 bg-muted rounded w-3/4"></div>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="rounded-lg border p-4 text-muted-foreground">
        <p>Unable to load recommendations</p>
      </div>
    )
  }

  if (recommendations.length === 0) {
    return (
      <div className="rounded-lg border p-4">
        <div className="flex items-center gap-2 text-green-500">
          <Check className="h-5 w-5" />
          <span className="font-medium">All clear!</span>
        </div>
        <p className="text-sm text-muted-foreground mt-1">
          No recommendations at this time. Your model is performing well.
        </p>
      </div>
    )
  }

  return (
    <div className="rounded-lg border">
      <div className="p-4 border-b bg-muted/30">
        <div className="flex items-center gap-2">
          <Lightbulb className="h-5 w-5 text-primary" />
          <span className="font-semibold">Recommendations</span>
          <span className="text-sm text-muted-foreground">({recommendations.length})</span>
        </div>
      </div>

      <div className="divide-y">
        {recommendations.map((rec, index) => (
          <div key={index} className="p-4">
            <div className="flex items-start gap-3">
              <button
                onClick={() => toggleExpand(index)}
                className="mt-1 text-muted-foreground hover:text-foreground"
              >
                {expandedItems.has(index) ? (
                  <ChevronDown className="h-4 w-4" />
                ) : (
                  <ChevronRight className="h-4 w-4" />
                )}
              </button>

              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-lg">{getCategoryIcon(rec.category)}</span>
                  <span className="font-medium truncate">{rec.title}</span>
                </div>

                <span
                  className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium border ${getPriorityColor(
                    rec.priority
                  )}`}
                >
                  {rec.priority}
                </span>

                <p className="text-sm text-muted-foreground mt-2">{rec.description}</p>

                {rec.estimated_impact && (
                  <p className="text-xs text-primary mt-1">
                    💡 {rec.estimated_impact}
                  </p>
                )}

                {expandedItems.has(index) && (
                  <div className="mt-3 space-y-2">
                    <p className="text-sm font-medium">Action Items:</p>
                    <ul className="space-y-1">
                      {rec.action_items.map((item, i) => {
                        const itemKey = `${rec.title}-${i}`
                        const isCompleted = completedItems.has(itemKey)
                        return (
                          <li key={i} className="flex items-start gap-2">
                            <button
                              onClick={() => toggleComplete(itemKey)}
                              className={`mt-0.5 h-4 w-4 rounded border flex-shrink-0 flex items-center justify-center ${
                                isCompleted
                                  ? "bg-green-500 border-green-500 text-white"
                                  : "border-muted-foreground"
                              }`}
                            >
                              {isCompleted && <Check className="h-3 w-3" />}
                            </button>
                            <span
                              className={`text-sm ${
                                isCompleted ? "line-through text-muted-foreground" : ""
                              }`}
                            >
                              {item}
                            </span>
                          </li>
                        )
                      })}
                    </ul>

                    {rec.docs_link && (
                      <a
                        href={rec.docs_link}
                        className="inline-flex items-center gap-1 text-sm text-primary hover:underline"
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <ExternalLink className="h-3 w-3" />
                        Learn more
                      </a>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}