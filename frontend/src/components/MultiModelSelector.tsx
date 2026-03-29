"use client"

import { useState, useEffect, useCallback } from "react"
import { 
  Brain, 
  ChevronDown, 
  Plus, 
  Settings, 
  Check,
  ExternalLink,
  Loader2
} from "lucide-react"
import { cn } from "@/lib/utils"
import { api } from "@/lib/api"

export interface ModelInfo {
  id: string
  name: string
  type: string
  version: string
  status: "healthy" | "degraded" | "down"
  lastPrediction: Date
  accuracy?: number
  driftScore?: number
}

interface MultiModelSelectorProps {
  selectedModelId: string
  onSelectModel: (modelId: string) => void
  className?: string
}

export function MultiModelSelector({ 
  selectedModelId, 
  onSelectModel,
  className 
}: MultiModelSelectorProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [models, setModels] = useState<ModelInfo[]>([])
  const [loading, setLoading] = useState(true)

  const fetchModels = useCallback(async () => {
    setLoading(true)
    try {
      const data = await api.listModels()
      const mapped: ModelInfo[] = data.models.map((m, idx) => ({
        id: m.model_id || String(idx + 1),
        name: m.name,
        type: m.model_type || m.framework || "Classification",
        version: m.version,
        status: "healthy" as const,
        lastPrediction: new Date(m.registered_at || Date.now()),
        accuracy: m.metrics?.accuracy,
        driftScore: m.metrics?.drift,
      }))
      
      // Also include the default Iris model if no models registered
      if (mapped.length === 0) {
        mapped.push({
          id: "1",
          name: "Iris Classifier",
          type: "Classification",
          version: "1.0.0",
          status: "healthy",
          lastPrediction: new Date(),
          accuracy: 0.95,
          driftScore: 0.12,
        })
      }
      
      setModels(mapped)
    } catch {
      // Fallback to default model on error
      setModels([{
        id: "1",
        name: "Iris Classifier",
        type: "Classification",
        version: "1.0.0",
        status: "healthy",
        lastPrediction: new Date(),
        accuracy: 0.95,
        driftScore: 0.12,
      }])
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchModels()
  }, [fetchModels])

  const selectedModel = models.find(m => m.id === selectedModelId)

  const getStatusColor = (status: ModelInfo["status"]) => {
    switch (status) {
      case "healthy":
        return "bg-green-500"
      case "degraded":
        return "bg-yellow-500"
      case "down":
        return "bg-red-500"
    }
  }

  return (
    <div className={cn("relative", className)}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        aria-expanded={isOpen}
        aria-haspopup="listbox"
        aria-label={selectedModel ? `Select model: ${selectedModel.name}` : "Select a model"}
        className={cn(
          "flex items-center gap-3 px-4 py-3 min-h-[44px] min-w-[240px]",
          "bg-card border border-border rounded-lg",
          "hover:bg-muted transition-colors",
          "focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 focus:ring-offset-background",
          "cursor-pointer"
        )}
      >
        <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
          <Brain className="h-4 w-4 text-primary" />
        </div>
        <div className="flex-1 text-left">
          <p className="text-sm font-medium">{selectedModel?.name || "Select model"}</p>
          <p className="text-xs text-muted-foreground">
            {selectedModel?.type} v{selectedModel?.version}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className={cn(
            "w-2 h-2 rounded-full",
            selectedModel && getStatusColor(selectedModel.status)
          )} />
          <ChevronDown className={cn(
            "h-4 w-4 text-muted-foreground transition-transform",
            isOpen && "rotate-180"
          )} />
        </div>
      </button>

      {isOpen && (
        <>
          <div 
            className="fixed inset-0 z-40" 
            onClick={() => setIsOpen(false)} 
          />
          <div className={cn(
            "absolute left-0 top-full mt-2 z-50",
            "w-80 bg-card border border-border rounded-lg shadow-lg",
            "overflow-hidden"
          )}>
            {/* Models List */}
            <div className="py-2 max-h-80 overflow-y-auto" role="listbox">
              {loading ? (
                <div className="flex items-center justify-center py-8 text-muted-foreground">
                  <Loader2 className="h-5 w-5 animate-spin mr-2" />
                  Loading models...
                </div>
              ) : models.length === 0 ? (
                <div className="flex items-center justify-center py-8 text-muted-foreground">
                  No models registered
                </div>
              ) : models.map((model) => (
                <button
                  key={model.id}
                  role="option"
                  aria-selected={model.id === selectedModelId}
                  onClick={() => {
                    onSelectModel(model.id)
                    setIsOpen(false)
                  }}
                  className={cn(
                    "w-full flex items-center gap-3 px-4 py-3 min-h-[44px]",
                    "hover:bg-muted transition-colors",
                    selectedModelId === model.id 
                      ? "bg-primary/10" 
                      : ""
                  )}
                >
                  <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                    <Brain className="h-4 w-4 text-primary" />
                  </div>
                  <div className="flex-1 text-left min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-medium truncate">{model.name}</p>
                      {selectedModelId === model.id && (
                        <Check className="h-3 w-3 text-primary shrink-0" />
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {model.type} • v{model.version}
                    </p>
                  </div>
                  <div className={cn(
                    "w-2 h-2 rounded-full shrink-0",
                    getStatusColor(model.status)
                  )} />
                </button>
              ))}
            </div>

            {/* Footer */}
            <div className="border-t py-2 px-2">
              <button
                aria-label="Add new model"
                className={cn(
                  "w-full flex items-center justify-center gap-2 px-3 py-3 min-h-[44px]",
                  "text-sm text-muted-foreground hover:text-foreground",
                  "hover:bg-muted rounded-lg transition-colors"
                )}
              >
                <Plus className="h-4 w-4" />
                <span>Add Model</span>
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  )
}

// Model statistics component
export function ModelStats({ modelId }: { modelId: string }) {
  const [model, setModel] = useState<ModelInfo | null>(null)

  useEffect(() => {
    async function fetchModelInfo() {
      try {
        const data = await api.listModels()
        const found = data.models.find(m => m.model_id === modelId)
        if (found) {
          setModel({
            id: found.model_id,
            name: found.name,
            type: found.model_type || found.framework || "Classification",
            version: found.version,
            status: "healthy",
            lastPrediction: new Date(found.registered_at || Date.now()),
            accuracy: found.metrics?.accuracy,
            driftScore: found.metrics?.drift,
          })
        } else {
          // Default model info
          setModel({
            id: "1",
            name: "Iris Classifier",
            type: "Classification",
            version: "1.0.0",
            status: "healthy",
            lastPrediction: new Date(),
            accuracy: 0.95,
            driftScore: 0.12,
          })
        }
      } catch {
        setModel({
          id: "1",
          name: "Iris Classifier",
          type: "Classification",
          version: "1.0.0",
          status: "healthy",
          lastPrediction: new Date(),
          accuracy: 0.95,
          driftScore: 0.12,
        })
      }
    }
    fetchModelInfo()
  }, [modelId])

  if (!model) return null

  return (
    <div className="flex items-center gap-6 text-sm">
      <div>
        <span className="text-muted-foreground">Status:</span>{" "}
        <span className={cn(
          "font-medium capitalize",
          model.status === "healthy" && "text-green-500",
          model.status === "degraded" && "text-yellow-500",
          model.status === "down" && "text-red-500"
        )}>
          {model.status}
        </span>
      </div>
      {model.accuracy && (
        <div>
          <span className="text-muted-foreground">Accuracy:</span>{" "}
          <span className="font-medium">{(model.accuracy * 100).toFixed(1)}%</span>
        </div>
      )}
      {model.driftScore !== undefined && (
        <div>
          <span className="text-muted-foreground">Drift:</span>{" "}
          <span className={cn(
            "font-medium",
            model.driftScore > 0.3 ? "text-red-500" : 
            model.driftScore > 0.15 ? "text-yellow-500" : "text-green-500"
          )}>
            {(model.driftScore * 100).toFixed(1)}%
          </span>
        </div>
      )}
    </div>
  )
}
