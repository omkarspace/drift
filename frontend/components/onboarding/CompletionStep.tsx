"use client"

import { useEffect, useState } from "react"
import { Check, Sparkles, ArrowRight, Loader2 } from "lucide-react"

interface CompletionStepProps {
  onComplete: () => void
  isDemoMode: boolean
}

export function CompletionStep({ onComplete, isDemoMode }: CompletionStepProps) {
  const [redirecting, setRedirecting] = useState(false)

  useEffect(() => {
    if (isDemoMode) {
      import("canvas-confetti").then((confetti) => {
        confetti.default({
          particleCount: 100,
          spread: 70,
          origin: { y: 0.6 },
          colors: ["#6366f1", "#8b5cf6", "#a855f7"],
        })
      })
    }
  }, [isDemoMode])

  const handleGoToDashboard = () => {
    setRedirecting(true)
    onComplete()
  }

  return (
    <div className="space-y-6">
      <div className="text-center">
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-secondary mb-4">
          <Check className="h-8 w-8 text-foreground" />
        </div>
        <h2 className="text-2xl font-bold">
          {isDemoMode ? "You're all set!" : "Setup Complete!"}
        </h2>
        <p className="text-muted-foreground mt-2">
          {isDemoMode
            ? "Your demo with Iris classifier is ready."
            : "Your model is now connected to Drift."}
        </p>
      </div>

      <div className="p-6 rounded-xl border bg-muted/30">
        <h3 className="font-semibold mb-4">What&rsquo;s next?</h3>
        
        <div className="space-y-3">
          <div className="flex items-start gap-3">
            <div className="w-6 h-6 rounded-full bg-primary/20 flex items-center justify-center flex-shrink-0 mt-0.5">
              <span className="text-xs font-medium">1</span>
            </div>
            <div>
              <p className="font-medium">View your dashboard</p>
              <p className="text-sm text-muted-foreground">
                Explore the health overview and metrics
              </p>
            </div>
          </div>
          
          <div className="flex items-start gap-3">
            <div className="w-6 h-6 rounded-full bg-primary/20 flex items-center justify-center flex-shrink-0 mt-0.5">
              <span className="text-xs font-medium">2</span>
            </div>
            <div>
              <p className="font-medium">Make predictions</p>
              <p className="text-sm text-muted-foreground">
                Try the prediction playground to see drift detection in action
              </p>
            </div>
          </div>
          
          <div className="flex items-start gap-3">
            <div className="w-6 h-6 rounded-full bg-primary/20 flex items-center justify-center flex-shrink-0 mt-0.5">
              <span className="text-xs font-medium">3</span>
            </div>
            <div>
              <p className="font-medium">Configure alerts</p>
              <p className="text-sm text-muted-foreground">
                Set up notifications for drift or performance issues
              </p>
            </div>
          </div>
        </div>
      </div>

      {!isDemoMode && (
        <div className="p-4 rounded-lg bg-yellow-500/10 border border-yellow-500/30 flex items-start gap-3">
          <Sparkles className="h-5 w-5 text-yellow-500 flex-shrink-0 mt-0.5" />
          <div>
            <p className="font-medium text-sm">Monitoring starting</p>
            <p className="text-sm text-muted-foreground">
              Your first monitoring report will be ready in ~5 minutes.
              We collect predictions over time to detect drift.
            </p>
          </div>
        </div>
      )}

      <button
        onClick={handleGoToDashboard}
        disabled={redirecting}
        className="w-full py-4 px-6 text-sm font-medium rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
      >
        {redirecting ? (
          <Loader2 className="h-5 w-5 animate-spin" />
        ) : (
          <ArrowRight className="h-5 w-5" />
        )}
        Go to Dashboard
      </button>
    </div>
  )
}
