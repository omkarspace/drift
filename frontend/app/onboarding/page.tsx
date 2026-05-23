"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { OnboardingProgress } from "@/components/onboarding/OnboardingProgress"
import { ConnectionStep } from "@/components/onboarding/ConnectionStep"
import { ReferenceDataStep } from "@/components/onboarding/ReferenceDataStep"
import { CompletionStep } from "@/components/onboarding/CompletionStep"
import { api, type OnboardingStatusResponse } from "@/lib/api"
import { Loader2 } from "lucide-react"
import { AppHeader } from "@/components/app-header"

type OnboardingStep = "connect" | "reference" | "complete"

export default function OnboardingPage() {
  const router = useRouter()
  const [currentStep, setCurrentStep] = useState<OnboardingStep>("connect")
  const [loading, setLoading] = useState(true)
  const [status, setStatus] = useState<OnboardingStatusResponse | null>(null)
  const [connectionMethod, setConnectionMethod] = useState<string | null>(null)
  const [modelId, setModelId] = useState("iris-classifier")
  const [apiKey, setApiKey] = useState("mlapi_demo_key")

  useEffect(() => {
    async function checkStatus() {
      try {
        const status = await api.getOnboardingStatus()
        setStatus(status)
        
        if (status.onboarding_complete) {
          router.push("/dashboard")
          return
        }
        
        if (status.reference_data_uploaded) {
          setCurrentStep("complete")
        } else if (status.model_registered) {
          setCurrentStep("reference")
        }
      } catch (err) {
        console.error("Failed to check onboarding status:", err)
      } finally {
        setLoading(false)
      }
    }
    checkStatus()
  }, [router])

  const handleConnectionSelect = (method: string) => {
    setConnectionMethod(method)
    if (method === "demo") {
      setCurrentStep("reference")
    }
  }

  const handleReferenceUploaded = () => {
    setCurrentStep("complete")
  }

  const handleComplete = () => {
    router.push("/dashboard")
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }

  const steps: OnboardingStep[] = ["connect", "reference", "complete"]
  const currentIndex = steps.indexOf(currentStep)

  return (
    <div className="min-h-screen bg-background">
      <AppHeader />
      <div className="max-w-4xl mx-auto py-8 sm:py-12 px-3 sm:px-4 pt-16 sm:pt-20">
        <div className="bg-card border rounded-2xl border border-border/30 p-4 sm:p-6">
          <OnboardingProgress currentStep={currentIndex} />
          
          <div className="mt-8">
            {currentStep === "connect" && (
              <ConnectionStep
                onSelect={handleConnectionSelect}
                connectionMethod={connectionMethod}
                modelId={modelId}
                setModelId={setModelId}
                apiKey={apiKey}
                setApiKey={setApiKey}
              />
            )}
            
            {currentStep === "reference" && (
              <ReferenceDataStep
                modelId={modelId}
                onUploadComplete={handleReferenceUploaded}
                isDemoMode={connectionMethod === "demo"}
              />
            )}
            
            {currentStep === "complete" && (
              <CompletionStep
                onComplete={handleComplete}
                isDemoMode={connectionMethod === "demo"}
              />
            )}
          </div>
        </div>
      </div>
    </div>
  )
}