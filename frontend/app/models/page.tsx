"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { 
  Brain, 
  Plus, 
  Search, 
  Trash2, 
  Edit, 
  MoreVertical,
  FileCode,
  FlaskConical,
  Sparkles,
  Settings
} from "lucide-react"

interface Model {
  id: string
  name: string
  type: string
  framework: string
  status: "active" | "inactive" | "drift"
  lastUpdated: string
  driftScore?: number
}

const mockModels: Model[] = [
  { id: "1", name: "Churn Prediction v2", type: "Classification", framework: "sklearn", status: "active", lastUpdated: "2 hours ago", driftScore: 0.02 },
  { id: "2", name: "Fraud Detector", type: "Classification", framework: "xgboost", status: "drift", lastUpdated: "15 mins ago", driftScore: 0.35 },
  { id: "3", name: "Recommendation Engine", type: "Ranking", framework: "pytorch", status: "active", lastUpdated: "1 day ago" },
  { id: "4", name: "Sentiment Analyzer", type: "NLP", framework: "transformers", status: "inactive", lastUpdated: "1 week ago" },
]

export default function ModelsPage() {
  const router = useRouter()
  const [search, setSearch] = useState("")
  const [models, setModels] = useState(mockModels)

  const filteredModels = models.filter(m => 
    m.name.toLowerCase().includes(search.toLowerCase()) ||
    m.framework.toLowerCase().includes(search.toLowerCase())
  )

  const getStatusColor = (status: string) => {
    switch(status) {
      case "active": return "bg-secondary text-foreground border-border"
      case "drift": return "bg-destructive/20 text-destructive border-destructive/30"
      default: return "bg-gray-500/20 text-gray-400 border-gray-500/30"
    }
  }

  const getFrameworkIcon = (framework: string) => {
    switch(framework) {
      case "sklearn": return <FlaskConical className="h-4 w-4" />
      case "xgboost": return <Brain className="h-4 w-4" />
      case "pytorch": return <Sparkles className="h-4 w-4" />
      case "transformers": return <FileCode className="h-4 w-4" />
      default: return <Brain className="h-4 w-4" />
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Models</h1>
          <p className="text-muted-foreground">Register and manage your ML models</p>
        </div>
        <button 
          onClick={() => router.push("/models/new")}
          className="inline-flex items-center gap-2 px-4 py-2 bg-primary text-background rounded-lg hover:opacity-90"
        >
          <Plus className="h-4 w-4" />
          Register Model
        </button>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <input
          type="text"
          placeholder="Search models..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full pl-10 pr-4 py-2 bg-muted/50 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-cyan-500"
        />
      </div>

      {/* Models Grid */}
      <div className="grid gap-4">
        {filteredModels.map((model) => (
          <div 
            key={model.id}
            className="p-4 rounded-xl border border-border bg-card/50 hover:bg-card/70 transition-colors group"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="h-12 w-12 rounded-lg bg-muted flex items-center justify-center text-muted-foreground">
                  {getFrameworkIcon(model.framework)}
                </div>
                <div>
                  <h3 className="font-semibold">{model.name}</h3>
                  <p className="text-sm text-muted-foreground">{model.type} • {model.framework}</p>
                </div>
              </div>
              
              <div className="flex items-center gap-4">
                {model.driftScore !== undefined && (
                  <div className={`px-3 py-1 rounded-full text-xs font-medium border ${
                    model.driftScore > 0.2 ? 'bg-destructive/20 text-destructive' :
                    model.driftScore > 0.1 ? 'bg-secondary text-muted-foreground' :
                    'bg-secondary text-foreground'
                  }`}>
                    Drift: {model.driftScore.toFixed(2)}
                  </div>
                )}
                
                <span className={`px-3 py-1 rounded-full text-xs font-medium border ${getStatusColor(model.status)}`}>
                  {model.status}
                </span>
                
                <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button className="p-2 hover:bg-muted rounded-lg">
                    <Edit className="h-4 w-4" />
                  </button>
                  <button className="p-2 hover:bg-muted rounded-lg">
                    <Settings className="h-4 w-4" />
                  </button>
                  <button className="p-2 hover:bg-muted rounded-lg text-destructive">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
            
            <div className="mt-3 pt-3 border-t border-border/20 flex items-center justify-between text-xs text-muted-foreground">
              <span>Last updated: {model.lastUpdated}</span>
              <button className="text-muted-foreground hover:underline">
                View details →
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Empty State */}
      {filteredModels.length === 0 && (
        <div className="text-center py-12">
          <Brain className="h-12 w-12 mx-auto mb-4 text-muted-foreground/50" />
          <h3 className="text-lg font-semibold mb-2">No models found</h3>
          <p className="text-muted-foreground mb-4">Register your first model to start monitoring</p>
          <button 
            onClick={() => router.push("/models/new")}
            className="inline-flex items-center gap-2 px-4 py-2 bg-primary text-background rounded-lg"
          >
            <Plus className="h-4 w-4" />
            Register Model
          </button>
        </div>
      )}
    </div>
  )
}