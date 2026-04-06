"use client"

import { Check } from "lucide-react"
import { cn } from "@/lib/utils"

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
              className={cn(
                "w-10 h-10 rounded-full flex items-center justify-center text-sm font-medium transition-colors",
                index < currentStep
                  ? "bg-green-500 text-white"
                  : index === currentStep
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted text-muted-foreground"
              )}
            >
              {index < currentStep ? (
                <Check className="h-5 w-5" />
              ) : (
                index + 1
              )}
            </div>
            <span className="mt-2 text-sm font-medium">{step.name}</span>
            <span className="text-xs text-muted-foreground hidden sm:inline">
              {step.description}
            </span>
          </div>
          
          {index < steps.length - 1 && (
            <div
              className={cn(
                "w-16 sm:w-24 h-0.5 mx-2",
                index < currentStep ? "bg-green-500" : "bg-muted"
              )}
            />
          )}
        </div>
      ))}
    </div>
  )
}
