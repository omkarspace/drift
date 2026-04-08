"use client"

import { useEffect } from "react"
import { AlertTriangle, RefreshCcw } from "lucide-react"

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    console.error("App boundary caught an error:", error)
  }, [error])

  return (
    <div className="flex flex-col items-center justify-center p-8 text-center min-h-[60vh] w-full animate-fade-in-up">
      <div className="flex h-20 w-20 items-center justify-center rounded-[2rem] bg-destructive/10 text-destructive mb-6 shadow-sm border border-destructive/20 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-destructive/10 to-transparent opacity-50" />
        <AlertTriangle className="h-10 w-10 relative z-10" />
      </div>
      <div className="space-y-3 mb-8">
        <h2 className="text-3xl font-black tracking-tight gradient-text">Application Error</h2>
        <p className="text-muted-foreground max-w-md mx-auto text-balance">
          We encountered an unexpected issue while rendering this section. Our monitoring has logged this anomaly.
        </p>
      </div>
      <button
        onClick={() => reset()}
        className="group relative flex items-center gap-2 overflow-hidden rounded-xl bg-primary px-6 py-3 font-semibold text-primary-foreground shadow-md transition-all hover:scale-105 active:scale-95"
      >
        <span className="absolute inset-0 bg-white/20 translate-y-full group-hover:translate-y-0 transition-transform duration-300 ease-out" />
        <RefreshCcw className="h-4 w-4 relative z-10" />
        <span className="relative z-10 uppercase tracking-wider text-[11px] font-bold">Restart Component</span>
      </button>
    </div>
  )
}
