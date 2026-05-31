"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { 
  ArrowLeft, 
  Brain, 
  FlaskConical, 
  Sparkles, 
  FileCode,
  Upload,
  CheckCircle2,
  AlertCircle
} from "lucide-react"

const frameworks = [
  { id: "sklearn", name: "scikit-learn", icon: FlaskConical },
  { id: "xgboost", name: "XGBoost", icon: Brain },
  { id: "lightgbm", name: "LightGBM", icon: Brain },
  { id: "pytorch", name: "PyTorch", icon: Sparkles },
  { id: "tensorflow", name: "TensorFlow", icon: Brain },
  { id: "transformers", name: "Transformers", icon: FileCode },
  { id: "custom", name: "Custom/Other", icon: Upload },
]

const modelTypes = [
  "Classification",
  "Regression",
  "Ranking",
  "NLP",
  "Object Detection",
  "Recommendation",
  "Time Series",
]

export default function NewModelPage() {
  const router = useRouter()
  const [step, setStep] = useState(1)
  const [formData, setFormData] = useState({
    name: "",
    type: "",
    framework: "",
    description: "",
    version: "1.0.0",
    baselinePath: "",
    apiEndpoint: "",
  })
  const [testingConnection, setTestingConnection] = useState(false)
  const [connectionStatus, setConnectionStatus] = useState<"idle" | "success" | "error">("idle")

  const testConnection = async () => {
    setTestingConnection(true)
    setConnectionStatus("idle")
    
    // Simulate API test
    await new Promise(r => setTimeout(r, 1500))
    setConnectionStatus(Math.random() > 0.3 ? "success" : "error")
    setTestingConnection(false)
  }

  const handleSubmit = () => {
    console.log("Submitting model:", formData)
    router.push("/models")
  }

  return (
    <div className="max-w-3xl mx-auto">
      {/* Header */}
      <div className="mb-8">
        <button 
          onClick={() => router.back()}
          className="flex items-center gap-2 text-muted-foreground hover:text-foreground mb-4"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Models
        </button>
        <h1 className="text-2xl font-bold">Register New Model</h1>
        <p className="text-muted-foreground">Add your model to start monitoring for drift</p>
      </div>

      {/* Progress */}
      <div className="flex items-center gap-4 mb-8">
        {[1, 2, 3].map((s) => (
          <div key={s} className="flex items-center gap-2">
            <div className={`h-8 w-8 rounded-full flex items-center justify-center text-sm font-medium ${
              step >= s ? "bg-primary text-background" : "bg-muted text-muted-foreground"
            }`}>
              {s}
            </div>
            <span className={`text-sm ${step >= s ? "text-foreground" : "text-muted-foreground"}`}>
              {s === 1 ? "Basic Info" : s === 2 ? "Framework" : "Integration"}
            </span>
            {s < 3 && <div className="w-8 h-px bg-border" />}
          </div>
        ))}
      </div>

      {/* Step Content */}
      <div className="space-y-6">
        {step === 1 && (
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-2">Model Name</label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="e.g., Churn Prediction v2"
                className="w-full px-4 py-2 bg-muted/50 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-cyan-500"
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium mb-2">Model Type</label>
              <select
                value={formData.type}
                onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                className="w-full px-4 py-2 bg-muted/50 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-cyan-500"
              >
                <option value="">Select type...</option>
                {modelTypes.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">Version</label>
              <input
                type="text"
                value={formData.version}
                onChange={(e) => setFormData({ ...formData, version: e.target.value })}
                placeholder="1.0.0"
                className="w-full px-4 py-2 bg-muted/50 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-cyan-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">Description (optional)</label>
              <textarea
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Brief description of what this model does..."
                rows={3}
                className="w-full px-4 py-2 bg-muted/50 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-cyan-500"
              />
            </div>
          </div>
        )}

        {step === 2 && (
          <div>
            <label className="block text-sm font-medium mb-4">Select Framework</label>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              {frameworks.map((fw) => {
                const Icon = fw.icon
                return (
                  <button
                    key={fw.id}
                    onClick={() => setFormData({ ...formData, framework: fw.id })}
                    className={`p-4 rounded-xl border transition-all ${
                      formData.framework === fw.id
                        ? "border-cyan-500 bg-muted"
                        : "border-border hover:border-cyan-500/50"
                    }`}
                  >
                    <Icon className={`h-6 w-6 mx-auto mb-2 ${
                      formData.framework === fw.id ? "text-muted-foreground" : "text-muted-foreground"
                    }`} />
                    <span className="text-sm font-medium">{fw.name}</span>
                  </button>
                )
              })}
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-2">Baseline Data Path (optional)</label>
              <input
                type="text"
                value={formData.baselinePath}
                onChange={(e) => setFormData({ ...formData, baselinePath: e.target.value })}
                placeholder="s3://bucket/baseline.parquet or /path/to/data.csv"
                className="w-full px-4 py-2 bg-muted/50 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-cyan-500"
              />
              <p className="text-xs text-muted-foreground mt-1">
                Reference dataset for drift comparison. Leave empty to use first logged data.
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">Model API Endpoint (optional)</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={formData.apiEndpoint}
                  onChange={(e) => setFormData({ ...formData, apiEndpoint: e.target.value })}
                  placeholder="https://api.example.com/v1/predict"
                  className="flex-1 px-4 py-2 bg-muted/50 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-cyan-500"
                />
                <button
                  onClick={testConnection}
                  disabled={!formData.apiEndpoint || testingConnection}
                  className="px-4 py-2 bg-muted border border-border rounded-lg hover:bg-muted/80 disabled:opacity-50"
                >
                  {testingConnection ? "Testing..." : "Test"}
                </button>
              </div>
              
              {connectionStatus !== "idle" && (
                <div className={`flex items-center gap-2 mt-2 text-sm ${
                  connectionStatus === "success" ? "text-foreground" : "text-destructive"
                }`}>
                  {connectionStatus === "success" ? (
                    <CheckCircle2 className="h-4 w-4" />
                  ) : (
                    <AlertCircle className="h-4 w-4" />
                  )}
                  {connectionStatus === "success" 
                    ? "Connection successful!" 
                    : "Failed to connect - check URL and retry"}
                </div>
              )}
              
              <p className="text-xs text-muted-foreground mt-1">
                Optional: Connect to your model&rsquo;s endpoint for live predictions
              </p>
            </div>
          </div>
        )}

        {/* Navigation */}
        <div className="flex justify-between pt-6 border-t border-border">
          {step > 1 ? (
            <button
              onClick={() => setStep(step - 1)}
              className="px-4 py-2 border border-border rounded-lg hover:bg-muted"
            >
              Back
            </button>
          ) : (
            <div />
          )}
          
          {step < 3 ? (
            <button
              onClick={() => setStep(step + 1)}
              disabled={step === 1 && (!formData.name || !formData.type)}
              className="px-6 py-2 bg-primary text-background rounded-lg hover:opacity-90 disabled:opacity-50"
            >
              Continue
            </button>
          ) : (
            <button
              onClick={handleSubmit}
              className="px-6 py-2 bg-primary text-background rounded-lg hover:opacity-90"
            >
              Register Model
            </button>
          )}
        </div>
      </div>
    </div>
  )
}