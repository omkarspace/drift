"use client"

import { useState } from "react"
import { CheckCircle2, Circle, ArrowRight, Brain, Zap, Bell, ShieldCheck, X } from "lucide-react"
import { Button } from "@/components/ui/button"

interface Step {
  id: string
  title: string
  description: string
  completed: boolean
  icon: any
  color: string
}

export function OnboardingChecklist() {
  const [dismissed, setDismissed] = useState(false)
  const [steps, setSteps] = useState<Step[]>([
    {
      id: "register",
      title: "Register Your First Model",
      description: "Add a model name, version, and feature set to the registry.",
      completed: true,
      icon: Brain,
      color: "text-violet-400 bg-violet-500/10",
    },
    {
      id: "reference",
      title: "Upload Reference Data",
      description: "Provide a baseline dataset for reflection calculations.",
      completed: true,
      icon: ShieldCheck,
      color: "text-emerald-400 bg-emerald-500/10",
    },
    {
      id: "prediction",
      title: "Record Live Reflections",
      description: "Integrate the Darpan SDK to start tracking real-world data.",
      completed: false,
      icon: Zap,
      color: "text-amber-400 bg-amber-500/10",
    },
    {
      id: "alerts",
      title: "Configure Alert Policies",
      description: "Set thresholds for reflection and performance notifications.",
      completed: false,
      icon: Bell,
      color: "text-rose-400 bg-rose-500/10",
    }
  ])

  const completedCount = steps.filter(s => s.completed).length
  const progress = (completedCount / steps.length) * 100

  if (progress === 100 || dismissed) return null

  return (
    <div className="relative overflow-hidden rounded-2xl border border-indigo-500/15 bg-gradient-to-br from-indigo-500/6 via-violet-500/4 to-transparent backdrop-blur-sm p-5 sm:p-6">
      {/* Glow */}
      <div className="pointer-events-none absolute -top-20 -right-20 h-40 w-40 rounded-full bg-indigo-500/8 blur-[80px]" />
      <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-indigo-500/25 to-transparent" />
      
      {/* Dismiss */}
      <button
        onClick={() => setDismissed(true)}
        className="absolute top-3 right-3 p-1.5 rounded-lg text-muted-foreground/30 hover:text-muted-foreground hover:bg-card/50 transition-colors z-10"
      >
        <X className="h-4 w-4" />
      </button>
      
      <div className="relative z-10 flex flex-col lg:flex-row gap-6 lg:items-center">
        <div className="flex-1 space-y-3 min-w-0">
          <div>
            <h2 className="text-base font-bold tracking-tight flex items-center gap-2 sm:text-lg">
              Welcome to <span className="bg-gradient-to-r from-indigo-400 to-violet-400 bg-clip-text text-transparent">Darpan</span>
            </h2>
            <p className="text-[11px] text-muted-foreground/50 mt-0.5">Complete these steps to unlock full observability.</p>
          </div>
          
          {/* Progress */}
          <div className="space-y-1.5">
            <div className="flex justify-between text-[10px] font-semibold text-muted-foreground/50">
              <span>Setup Progress</span>
              <span className="text-indigo-400">{completedCount}/{steps.length}</span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-muted/15 overflow-hidden">
              <div 
                className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-violet-500 transition-all duration-700"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        </div>

        <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-2">
          {steps.map((step) => {
            const Icon = step.icon
            return (
              <div 
                key={step.id} 
                className={`group flex items-center gap-2.5 p-2.5 rounded-xl border transition-all ${
                  step.completed 
                    ? "border-emerald-500/10 bg-emerald-500/5" 
                    : "border-border/20 bg-card/20 hover:border-border/40"
                }`}
              >
                <div className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${
                  step.completed ? "bg-emerald-500/10 text-emerald-400" : step.color
                }`}>
                  <Icon className="w-3.5 h-3.5" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] font-semibold truncate">{step.title}</p>
                  <p className="text-[9px] text-muted-foreground/40 truncate">{step.description}</p>
                </div>
                {step.completed ? (
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0 text-emerald-500" />
                ) : (
                  <Circle className="w-3.5 h-3.5 shrink-0 text-muted-foreground/20" />
                )}
              </div>
            )
          })}
        </div>
      </div>
      
      <div className="relative z-10 mt-4 pt-3 border-t border-border/10 flex items-center justify-between">
        <div className="hidden sm:flex items-center gap-1.5 text-[9px] font-semibold uppercase tracking-wider text-muted-foreground/30">
          <ShieldCheck className="w-3 h-3" />
          Enterprise Ready
        </div>
        <Button variant="ghost" size="sm" className="h-8 rounded-lg text-[11px] text-muted-foreground/50 hover:text-foreground gap-1.5 px-3">
          Quick Start Docs
          <ArrowRight className="w-3 h-3" />
        </Button>
      </div>
    </div>
  )
}
