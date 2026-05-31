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
  AlertCircle,
} from "lucide-react"
import { cn } from "@/lib/utils"

const frameworks = [
  { id: "sklearn", name: "scikit-learn", icon: FlaskConical },
  { id: "xgboost", name: "XGBoost", icon: Brain },
  { id: "lightgbm", name: "LightGBM", icon: Brain },
  { id: "pytorch", name: "PyTorch", icon: Sparkles },
  { id: "transformers", name: "Transformers", icon: FileCode },
]

export default function NewModelPage() {
  const router = useRouter()
  const [step, setStep] = useState(1)
  const [name, setName] = useState("")
  const [selectedFramework, setSelectedFramework] = useState("")
  const [modelType, setModelType] = useState("")
  const [version, setVersion] = useState("1.0.0")
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async () => {
    setSubmitting(true)
    await new Promise((r) => setTimeout(r, 1000))
    setSubmitting(false)
    router.push("/models")
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {/* Back */}
      <button
        onClick={() => router.back()}
        className="flex items-center gap-2 text-sm text-zinc-400 hover:text-white transition-colors"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to models
      </button>

      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-white">Register Model</h1>
        <p className="text-sm text-zinc-400 mt-1">Add a new ML model to monitoring</p>
      </div>

      {/* Steps */}
      <div className="flex items-center gap-2 text-sm">
        {[1, 2, 3].map((s) => (
          <div key={s} className="flex items-center gap-2">
            <div
              className={cn(
                "w-8 h-8 rounded-full flex items-center justify-center text-xs font-medium transition-colors",
                step === s
                  ? "bg-emerald-400 text-zinc-950"
                  : step > s
                  ? "bg-emerald-400/20 text-emerald-400"
                  : "bg-white/5 text-zinc-500"
              )}
            >
              {step > s ? <CheckCircle2 className="h-4 w-4" /> : s}
            </div>
            <span className={cn(step === s ? "text-white" : "text-zinc-500")}>
              {s === 1 ? "Details" : s === 2 ? "Framework" : "Confirm"}
            </span>
            {s < 3 && <div className="w-8 h-px bg-white/10" />}
          </div>
        ))}
      </div>

      {/* Step 1: Basic Info */}
      {step === 1 && (
        <div className="glass rounded-xl p-6 space-y-4">
          <div>
            <label className="text-sm text-zinc-400 mb-1.5 block">Model Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Churn Prediction v2"
              className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-2.5 text-white placeholder-zinc-600 outline-none focus:border-emerald-400/50 transition-colors"
            />
          </div>
          <div>
            <label className="text-sm text-zinc-400 mb-1.5 block">Model Type</label>
            <select
              value={modelType}
              onChange={(e) => setModelType(e.target.value)}
              className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-2.5 text-white outline-none focus:border-emerald-400/50 transition-colors"
            >
              <option value="" disabled>Select type</option>
              <option value="Classification">Classification</option>
              <option value="Regression">Regression</option>
              <option value="Ranking">Ranking</option>
              <option value="NLP">NLP</option>
              <option value="Other">Other</option>
            </select>
          </div>
          <div>
            <label className="text-sm text-zinc-400 mb-1.5 block">Version</label>
            <input
              type="text"
              value={version}
              onChange={(e) => setVersion(e.target.value)}
              placeholder="1.0.0"
              className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-2.5 text-white placeholder-zinc-600 outline-none focus:border-emerald-400/50 transition-colors"
            />
          </div>
          <div className="flex justify-end">
            <button
              onClick={() => setStep(2)}
              disabled={!name || !modelType}
              className="px-4 py-2 bg-emerald-400 text-zinc-950 rounded-lg font-medium hover:bg-emerald-300 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Next
            </button>
          </div>
        </div>
      )}

      {/* Step 2: Framework */}
      {step === 2 && (
        <div className="glass rounded-xl p-6 space-y-4">
          <p className="text-sm text-zinc-400">Select the framework used to train this model</p>
          <div className="grid grid-cols-2 gap-3">
            {frameworks.map((fw) => {
              const Icon = fw.icon
              const selected = selectedFramework === fw.id
              return (
                <button
                  key={fw.id}
                  onClick={() => setSelectedFramework(fw.id)}
                  className={cn(
                    "flex items-center gap-3 p-4 rounded-xl border transition-all",
                    selected
                      ? "border-emerald-400/50 bg-emerald-400/10"
                      : "border-white/10 bg-white/5 hover:border-white/20"
                  )}
                >
                  <Icon className="h-5 w-5 text-zinc-400" />
                  <span className="text-sm text-white">{fw.name}</span>
                </button>
              )
            })}
          </div>
          <div className="flex justify-between">
            <button onClick={() => setStep(1)} className="text-sm text-zinc-400 hover:text-white transition-colors">
              Back
            </button>
            <button
              onClick={() => setStep(3)}
              disabled={!selectedFramework}
              className="px-4 py-2 bg-emerald-400 text-zinc-950 rounded-lg font-medium hover:bg-emerald-300 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Next
            </button>
          </div>
        </div>
      )}

      {/* Step 3: Confirm */}
      {step === 3 && (
        <div className="glass rounded-xl p-6 space-y-4">
          <h3 className="text-white font-semibold">Review & Register</h3>
          <div className="space-y-3">
            {[
              { label: "Name", value: name },
              { label: "Type", value: modelType },
              { label: "Framework", value: frameworks.find((f) => f.id === selectedFramework)?.name },
              { label: "Version", value: version },
            ].map((item) => (
              <div key={item.label} className="flex justify-between py-2 border-b border-white/5">
                <span className="text-sm text-zinc-400">{item.label}</span>
                <span className="text-sm text-white">{item.value}</span>
              </div>
            ))}
          </div>
          <div className="flex justify-between pt-2">
            <button onClick={() => setStep(2)} className="text-sm text-zinc-400 hover:text-white transition-colors">
              Back
            </button>
            <button
              onClick={handleSubmit}
              disabled={submitting}
              className="inline-flex items-center gap-2 px-6 py-2.5 bg-emerald-400 text-zinc-950 rounded-xl font-medium hover:bg-emerald-300 transition-colors disabled:opacity-50"
            >
              {submitting ? "Registering..." : "Register Model"}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
