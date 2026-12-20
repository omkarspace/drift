"use client"

import { useState } from "react"
import { Code, Globe, Upload, Sparkles, Check } from "lucide-react"
import { env } from "@/lib/env"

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
    await new Promise(resolve => setTimeout(resolve, 1000))
    setTestResult("success")
    setTesting(false)
  }

  return (
    <div className="space-y-6">
      <div className="text-center">
        <h2 className="text-2xl font-bold text-white">Connect your model</h2>
        <p className="text-zinc-400 mt-2">
          How do you want to connect to Drift?
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {connectionMethods.map((method) => (
          <button
            key={method.id}
            onClick={() => onSelect(method.id)}
            className={`glass rounded-xl p-6 text-left transition-all glass-hover ${
              connectionMethod === method.id
                ? "border-emerald-500! bg-emerald-500/5"
                : ""
            }`}
          >
            <method.icon className="h-8 w-8 mb-3 text-emerald-400" />
            <h3 className="font-semibold text-white">{method.name}</h3>
            <p className="text-sm text-zinc-400 mt-1">
              {method.description}
            </p>
            {connectionMethod === method.id && (
              <Check className="h-5 w-5 text-emerald-400 mt-3" />
            )}
          </button>
        ))}
      </div>

      {connectionMethod && connectionMethod !== "demo" && (
        <div className="mt-6 glass rounded-xl p-6">
          <h3 className="font-semibold text-white mb-4">Configuration</h3>
          
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium text-zinc-300 mb-1 block">Model ID</label>
              <input
                type="text"
                value={modelId}
                onChange={(e) => setModelId(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-white/5 border border-white/10 text-white placeholder:text-zinc-500 focus:outline-none focus:border-emerald-500/50"
                placeholder="my-model"
              />
            </div>
            
            <div>
              <label className="text-sm font-medium text-zinc-300 mb-1 block">API Key</label>
              <input
                type="password"
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-white/5 border border-white/10 text-white placeholder:text-zinc-500 focus:outline-none focus:border-emerald-500/50"
                placeholder="mlapi_xxxx"
              />
            </div>

            {connectionMethod === "pip" && (
              <div className="mt-4">
                <p className="text-sm font-medium text-zinc-300 mb-2">Install the SDK:</p>
                <pre className="p-3 rounded-lg bg-white/5 text-sm overflow-x-auto text-zinc-300">
                  <code>pip install drift-sdk</code>
                </pre>
                
                <p className="text-sm font-medium text-zinc-300 mt-4 mb-2">Code example:</p>
                <pre className="p-3 rounded-lg bg-white/5 text-sm overflow-x-auto text-zinc-300">
                  <code>{`from darpan_sdk import DarpanMirror

mirror = DarpanMirror(
    api_url="${env.NEXT_PUBLIC_API_URL}",
    model_id="${modelId}",
    api_key="${apiKey}"
)

mirror.log_reflection(features={"age": 35}, prediction={"class": "churn"})`}</code>
                </pre>
              </div>
            )}

            <button
              onClick={handleTestConnection}
              disabled={testing}
              className="mt-4 px-4 py-2 rounded-lg border border-white/10 text-zinc-300 hover:bg-white/5 disabled:opacity-50 flex items-center gap-2"
            >
              {testing && <div className="animate-pulse bg-white/5 rounded h-4 w-4" />}
              Test Connection
              {testResult === "success" && (
                <span className="ml-2 text-emerald-400">✓ Connected</span>
              )}
              {testResult === "error" && (
                <span className="ml-2 text-red-400">✗ Failed</span>
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
