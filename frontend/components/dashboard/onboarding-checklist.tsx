"use client"

import { useState } from "react"
import { CheckCircle2, Circle, ArrowRight, Brain, Gauge, Zap, Bell, ShieldCheck } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"

interface Step {
  id: string
  title: string
  description: string
  completed: boolean
  icon: any
}

export function OnboardingChecklist() {
  const [steps, setSteps] = useState<Step[]>([
    {
      id: "register",
      title: "Register Your First Model",
      description: "Add a model name, version, and feature set to the registry.",
      completed: true,
      icon: Brain
    },
    {
      id: "reference",
      title: "Upload Reference Data",
      description: "Provide a baseline dataset for drift calculations.",
      completed: true,
      icon: ShieldCheck
    },
    {
      id: "prediction",
      title: "Send Live Predictions",
      description: "Integrate the Drift SDK to start tracking real-world data.",
      completed: false,
      icon: Zap
    },
    {
      id: "alerts",
      title: "Configure Alert Policies",
      description: "Set thresholds for drift and performance notifications.",
      completed: false,
      icon: Bell
    }
  ])

  const completedCount = steps.filter(s => s.completed).length
  const progress = (completedCount / steps.length) * 100

  if (progress === 100) return null

  return (
    <div className="glass-strong rounded-3xl border border-primary/20 p-6 sm:p-8 animate-fade-in mb-8 relative overflow-hidden">
      {/* Background Glow */}
      <div className="absolute -top-24 -right-24 w-64 h-64 bg-primary/5 rounded-full blur-3xl pointer-events-none" />
      
      <div className="flex flex-col lg:flex-row gap-8 lg:items-center">
        <div className="flex-1 space-y-4">
          <div className="space-y-1">
             <h2 className="text-2xl font-black tracking-tight flex items-center gap-2">
               Welcome to Drift <span className="text-primary">v2.1</span>
             </h2>
             <p className="text-muted-foreground">Complete these steps to unlock full platform observability.</p>
          </div>
          
          <div className="space-y-2">
            <div className="flex justify-between text-xs font-bold uppercase tracking-widest text-muted-foreground">
              <span>Setup Progress</span>
              <span className="text-primary">{completedCount} / {steps.length} Complete</span>
            </div>
            <Progress value={progress} className="h-2 bg-muted/40" />
          </div>
        </div>

        <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-3">
          {steps.map((step) => {
            const Icon = step.icon
            return (
              <div 
                key={step.id} 
                className={`group flex items-center gap-3 p-3 rounded-2xl border transition-all ${
                  step.completed 
                    ? "bg-emerald-500/5 border-emerald-500/10 text-emerald-600 dark:text-emerald-400" 
                    : "bg-muted/30 border-border/40 hover:border-primary/30"
                }`}
              >
                <div className={`p-2 rounded-lg ${
                  step.completed ? "bg-emerald-500/10" : "bg-muted group-hover:bg-primary/10 transition-colors"
                }`}>
                  <Icon className="w-4 h-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold truncate">{step.title}</p>
                  <p className="text-[10px] text-muted-foreground/60 truncate">{step.description}</p>
                </div>
                {step.completed ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                ) : (
                  <Circle className="w-4 h-4 shrink-0 text-muted-foreground/30" />
                )}
              </div>
            )
          })}
        </div>
      </div>
      
      <div className="mt-8 flex items-center justify-between border-t border-border/10 pt-6">
        <div className="hidden sm:flex items-center gap-2 text-[10px] font-bold uppercase tracking-tighter text-muted-foreground">
          <ShieldCheck className="w-3.5 h-3.5" />
          Enterprise Monitoring Ready
        </div>
        <Button variant="outline" className="rounded-xl border-border/60 gap-2 h-10 px-6 group">
          Quick Start Documentation
          <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
        </Button>
      </div>
    </div>
  )
}
