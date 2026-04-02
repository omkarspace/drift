"use client"

import { useState, useEffect, useCallback } from "react"
import { cn } from "@/lib/utils"
import { 
  Gauge, TrendingUp, Grid3x3, Users, AlertTriangle, Beaker, 
  MessageSquare, BarChart3, GitFork, FlaskConical, Settings2, 
  Activity, Clock, Database, TestTube, ChevronUp 
} from "lucide-react"

const sections = [
  { id: "key-metrics", label: "Key Metrics", icon: Gauge },
  { id: "model-performance", label: "Performance", icon: TrendingUp },
  { id: "confusion-matrix", label: "Confusion Matrix", icon: Grid3x3 },
  { id: "slice-fairness", label: "Slice & Fairness", icon: Users },
  { id: "alert-drilldown", label: "Alerts", icon: AlertTriangle },
  { id: "prediction-playground", label: "Playground", icon: Beaker },
  { id: "ai-assistant", label: "AI Assistant", icon: MessageSquare },
  { id: "prediction-distribution", label: "Distribution", icon: BarChart3 },
  { id: "feature-attribution", label: "Attribution", icon: GitFork },
  { id: "ab-testing", label: "A/B Testing", icon: FlaskConical },
  { id: "custom-metrics", label: "Custom Metrics", icon: Settings2 },
  { id: "feature-drift", label: "Feature Drift", icon: Activity },
  { id: "api-performance", label: "API Performance", icon: Clock },
  { id: "model-info", label: "Model Info", icon: Database },
  { id: "prediction-tester", label: "Tester", icon: TestTube },
]

export function DashboardTOC() {
  const [activeSection, setActiveSection] = useState<string>("")
  const [showBackToTop, setShowBackToTop] = useState(false)

  const handleScroll = useCallback(() => {
    setShowBackToTop(window.scrollY > 400)

    const scrollPos = window.scrollY + 120
    for (let i = sections.length - 1; i >= 0; i--) {
      const el = document.getElementById(sections[i].id)
      if (el && el.offsetTop <= scrollPos) {
        setActiveSection(sections[i].id)
        return
      }
    }
    setActiveSection(sections[0]?.id || "")
  }, [])

  useEffect(() => {
    handleScroll()
    window.addEventListener("scroll", handleScroll, { passive: true })
    return () => window.removeEventListener("scroll", handleScroll)
  }, [handleScroll])

  const scrollTo = (id: string) => {
    const el = document.getElementById(id)
    if (el) {
      const top = el.offsetTop - 80
      window.scrollTo({ top, behavior: "smooth" })
    }
  }

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" })
  }

  return (
    <nav aria-label="Dashboard sections" className="sticky top-16 z-30 -mx-4 px-4 mb-6">
      <div className="flex items-center gap-1 overflow-x-auto pb-2 scrollbar-none">
        {sections.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => scrollTo(id)}
            aria-current={activeSection === id ? "true" : undefined}
            className={cn(
              "flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-full whitespace-nowrap transition-all shrink-0",
              activeSection === id
                ? "bg-primary/10 text-primary border border-primary/30"
                : "text-muted-foreground hover:text-foreground hover:bg-muted/50 border border-transparent"
            )}
          >
            <Icon className="h-3 w-3" />
            {label}
          </button>
        ))}
        {showBackToTop && (
          <button
            onClick={scrollToTop}
            aria-label="Scroll to top"
            className="flex items-center justify-center ml-auto p-1.5 text-muted-foreground hover:text-foreground hover:bg-muted/50 rounded-full transition-colors shrink-0"
          >
            <ChevronUp className="h-4 w-4" />
          </button>
        )}
      </div>
    </nav>
  )
}
