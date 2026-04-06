"use client"

import { useState } from "react"
import { Code, Globe, Upload, Sparkles, Check, Loader2 } from "lucide-react"
import { cn } from "@/lib/utils"
import { api } from "@/lib/api"
import { Button } from "@/components/ui/button"

interface ConnectionStepProps {
  onSelect: (method: string) => void
  connectionMethod: string | null
  modelId: string
  setModelId: (id: string) => void
  apiKey: string
  setApiKey: (key: string) => void
}

const connectionMethods = [
  {
    id: "pip",
    name: "pip SDK — Python",
    description: "Use our Python SDK for seamless integration",
    icon: Code,
  },
  {
    id: "rest",
    name: "REST API — Any language",
    description: "Send predictions via HTTP requests",
    icon: Globe,
  },
  {
    id: "upload",
    name: "File upload — CSV",
    description: "Upload historical data for analysis",
    icon: Upload,
  },
  {
    id: "demo",
    name: "Demo mode — Iris",
    description: "Try with our sample Iris classifier",
    icon: Sparkles,
  },
]

export function ConnectionStep({
  onSelect,
  connectionMethod,
  modelId,
  setModelId,
  apiKey,
  setApiKey,
}: ConnectionStepProps) {
  const [testing, setTesting] = useState(false)
  const [testResult, setTestResult] = useState<"success" | "error" | null>(null)

  const handleTestConnection = async () => {
    setTesting(true)
    setTestResult(null)
    try {
      await api.getPlatformHealth()
      setTestResult("success")
    } catch {
      setTestResult("error")
    } finally {
      setTesting(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="text-center">
        <h2 className="text-2xl font-bold">Connect your model</h2>
        <p className="text-muted-foreground mt-2">
          How do you want to connect to Drift?
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {connectionMethods.map((method) => (
          <button
            key={method.id}
            onClick={() => onSelect(method.id)}
            className={cn(
              "p-6 rounded-xl border text-left transition-all hover:border-primary/50",
              connectionMethod === method.id
                ? "border-primary bg-primary/5"
                : "border-border bg-card hover:bg-muted/50"
            )}
          >
            <method.icon className="h-8 w-8 mb-3 text-primary" />
            <h3 className="font-semibold">{method.name}</h3>
            <p className="text-sm text-muted-foreground mt-1">
              {method.description}
            </p>
            {connectionMethod === method.id && (
              <Check className="h-5 w-5 text-primary mt-3" />
            )}
          </button>
        ))}
      </div>

      {connectionMethod && connectionMethod !== "demo" && (
        <div className="mt-6 p-6 rounded-xl border bg-muted/30">
          <h3 className="font-semibold mb-4">Configuration</h3>
          
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium mb-1 block">Model ID</label>
              <input
                type="text"
                value={modelId}
                onChange={(e) => setModelId(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border bg-background"
                placeholder="my-model"
              />
            </div>
            
            <div>
              <label className="text-sm font-medium mb-1 block">API Key</label>
              <input
                type="password"
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border bg-background"
                placeholder="mlapi_xxxx"
              />
            </div>

            {connectionMethod === "pip" && (
              <div className="mt-4">
                <p className="text-sm font-medium mb-2">Install the SDK:</p>
                <pre className="p-3 rounded-lg bg-background text-sm overflow-x-auto">
                  <code>pip install drift-sdk</code>
                </pre>
                
                <p className="text-sm font-medium mt-4 mb-2">Code example:</p>
                <pre className="p-3 rounded-lg bg-background text-sm overflow-x-auto">
                  <code>{`from drift_sdk import DriftClient

client = DriftClient(
    api_url="http://localhost:8000",
    model_id="${modelId}",
    api_key="${apiKey}"
)

# Wrap your model:
model = client.wrap(your_sklearn_model)

# Predictions are now logged automatically!`}</code>
                </pre>
              </div>
            )}

            <Button
              onClick={handleTestConnection}
              disabled={testing}
              variant="outline"
              className="mt-4"
            >
              {testing && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Test Connection
              {testResult === "success" && (
                <span className="ml-2 text-green-500">✓ Connected</span>
              )}
              {testResult === "error" && (
                <span className="ml-2 text-red-500">✗ Failed</span>
              )}
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
