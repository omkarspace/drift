"use client"

import { Check } from "lucide-react"

interface OnboardingProgressProps {
  currentStep: number
}

const steps = [
  { name: "Connect", description: "Link your model" },
  { name: "Reference", description: "Upload baseline data" },
  { name: "Complete", description: "View dashboard" },
]

export function OnboardingProgress({ currentStep }: OnboardingProgressProps) {
  return (
    <div className="flex items-center justify-center">
      {steps.map((step, index) => (
        <div key={step.name} className="flex items-center">
          <div className="flex flex-col items-center">
            <div
              className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-medium transition-all ${
                index < currentStep
                  ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30"
                  : index === currentStep
                  ? "bg-white/10 text-white border border-white/20"
                  : "bg-white/5 text-zinc-500 border border-white/10"
              }`}
            >
              {index < currentStep ? (
                <Check className="h-5 w-5" />
              ) : (
                index + 1
              )}
            </div>
            <span className="mt-2 text-sm font-medium text-white">{step.name}</span>
            <span className="text-xs text-zinc-400 hidden sm:inline">
              {step.description}
            </span>
          </div>
          
          {index < steps.length - 1 && (
            <div
              className={`w-16 sm:w-24 h-0.5 mx-2 ${
                index < currentStep ? "bg-emerald-500/50" : "bg-white/10"
              }`}
            />
          )}
        </div>
      ))}
    </div>
  )
}
