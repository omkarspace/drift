"use client"

import { useEffect, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { Loader2 } from 'lucide-react'

export default function AuthCallbackPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    // Check for error in URL params
    const errorParam = searchParams.get('error')
    const errorDescription = searchParams.get('error_description')
    
    if (errorParam) {
      setError(errorDescription || errorParam)
      return
    }

    // Check for code in URL (OAuth callback)
    const code = searchParams.get('code')
    
    if (code) {
      // The code will be exchanged for a session by Supabase automatically
      // due to detectSessionInUrl: true in the Supabase config
      // We just need to wait a moment and then redirect
      const timer = setTimeout(() => {
        router.push('/dashboard')
      }, 2000)
      
      return () => clearTimeout(timer)
    }

    // No code and no error - redirect to login
    router.push('/login')
  }, [searchParams, router])

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-destructive mb-4">Authentication Error</h1>
          <p className="text-muted-foreground mb-4">{error}</p>
          <button
            onClick={() => router.push('/login')}
            aria-label="Return to login page"
            className="inline-flex items-center justify-center px-4 py-3 min-h-[44px] text-primary hover:underline focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 focus:ring-offset-background rounded"
          >
            Back to Login
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <div className="text-center">
        <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4 text-primary" />
        <h1 className="text-xl font-semibold mb-2">Completing authentication...</h1>
        <p className="text-muted-foreground">Please wait while we redirect you to the dashboard.</p>
      </div>
    </div>
  )
}
