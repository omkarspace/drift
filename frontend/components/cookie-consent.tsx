"use client"

import { useState, useEffect } from "react"
import { Cookie, X } from "lucide-react"

export function CookieConsent() {
  const [isVisible, setIsVisible] = useState(false)

  useEffect(() => {
    // Check if user has already accepted or rejected cookies
    const consent = localStorage.getItem("darpan_cookie_consent")
    if (!consent) {
      // Small delay to not overwhelm user immediately on load
      const timer = setTimeout(() => setIsVisible(true), 1500)
      return () => clearTimeout(timer)
    }
  }, [])

  const acceptCookies = () => {
    localStorage.setItem("darpan_cookie_consent", "accepted")
    setIsVisible(false)
  }

  const declineCookies = () => {
    localStorage.setItem("darpan_cookie_consent", "declined")
    setIsVisible(false)
  }

  if (!isVisible) return null

  return (
    <div className="fixed bottom-4 left-4 right-4 z-50 sm:bottom-6 sm:left-auto sm:right-6 sm:max-w-sm animate-in slide-in-from-bottom-5 duration-500">
      <div className="bg-card border rounded-2xl border border-border/40 p-6 shadow-2xl relative overflow-hidden">
        {/* Ambient background glow */}
        <div className="absolute -top-10 -right-10 w-32 h-32 bg-primary/20 blur-3xl rounded-full pointer-events-none" />
        
        <button 
          onClick={declineCookies}
          className="absolute top-4 right-4 text-muted-foreground hover:text-foreground transition-colors"
          aria-label="Close"
        >
          <X className="w-4 h-4" />
        </button>
        
        <div className="flex gap-4">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <Cookie className="h-5 w-5" />
          </div>
          <div className="space-y-3">
            <div>
              <h3 className="font-semibold tracking-tight text-foreground">Cookie Preferences</h3>
              <p className="mt-1 text-xs text-muted-foreground leading-relaxed">
                We use cookies to ensure the platform functions securely (session management), and to analyze traffic. We do not sell your data.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row gap-2">
              <button
                onClick={acceptCookies}
                className="w-full rounded-xl bg-primary px-3 py-2 text-xs font-semibold tracking-tight text-primary-foreground hover:bg-primary/90 transition-colors"
              >
                Accept All
              </button>
              <button
                onClick={declineCookies}
                className="w-full rounded-xl border border-border bg-transparent px-3 py-2 text-xs font-semibold tracking-tight text-foreground hover:bg-muted transition-colors"
              >
                Essential Only
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
