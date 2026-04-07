"use client"

import { useState, useEffect } from "react"
import { 
  Brain, 
  ChevronDown, 
  Plus, 
  Check,
  Loader2
} from "lucide-react"
import { cn } from "@/lib/utils"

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

  useEffect(() => {
    setLoading(false)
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
  }, [])

  const selectedModel = models.find(m => m.id === selectedModelId)

  const getStatusColor = (status: ModelInfo["status"]) => {
    switch (status) {
      case "healthy": return "bg-green-500"
      case "degraded": return "bg-yellow-500"
      case "down": return "bg-red-500"
    }
  }

  return (
    <div className={cn("relative", className)}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        aria-expanded={isOpen}
        className={cn(
          "flex items-center gap-3 px-4 py-3 min-h-[44px] min-w-[240px]",
          "bg-card border border-border rounded-lg",
          "hover:bg-muted transition-colors",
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
          <div className="fixed inset-0 z-40" onClick={() => setIsOpen(false)} />
          <div className={cn(
            "absolute left-0 top-full mt-2 z-50",
            "w-80 bg-card border border-border rounded-lg shadow-lg overflow-hidden"
          )}>
            <div className="py-2 max-h-80 overflow-y-auto">
              {loading ? (
                <div className="flex items-center justify-center py-8 text-muted-foreground">
                  <Loader2 className="h-5 w-5 animate-spin mr-2" />
                  Loading models...
                </div>
              ) : models.map((model) => (
                <button
                  key={model.id}
                  onClick={() => {
                    onSelectModel(model.id)
                    setIsOpen(false)
                  }}
                  className={cn(
                    "w-full flex items-center gap-3 px-4 py-3 min-h-[44px]",
                    "hover:bg-muted transition-colors",
                    selectedModelId === model.id ? "bg-primary/10" : ""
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
                  <div className={cn("w-2 h-2 rounded-full shrink-0", getStatusColor(model.status))} />
                </button>
              ))}
            </div>
            <div className="border-t py-2 px-2">
              <button className="w-full flex items-center justify-center gap-2 px-3 py-3 min-h-[44px] text-sm text-muted-foreground hover:text-foreground hover:bg-muted rounded-lg transition-colors">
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

export function ModelStats({ modelId }: { modelId: string }) {
  return (
    <div className="flex items-center gap-6 text-sm">
      <div>
        <span className="text-muted-foreground">Status:</span>{" "}
        <span className="font-medium text-green-500">healthy</span>
      </div>
      <div>
        <span className="text-muted-foreground">Accuracy:</span>{" "}
        <span className="font-medium">95.0%</span>
      </div>
      <div>
        <span className="text-muted-foreground">Drift:</span>{" "}
        <span className="font-medium text-yellow-500">12.0%</span>
      </div>
    </div>
  )
}