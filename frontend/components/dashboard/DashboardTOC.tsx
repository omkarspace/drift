"use client"

import { cn } from "@/lib/utils"

const sections = [
  { id: "key-metrics", label: "Key Metrics" },
  { id: "model-performance", label: "Performance" },
  { id: "confusion-matrix", label: "Confusion Matrix" },
  { id: "slice-fairness", label: "Slice & Fairness" },
  { id: "alert-drilldown", label: "Alerts" },
  { id: "prediction-playground", label: "Playground" },
  { id: "ai-assistant", label: "AI Assistant" },
  { id: "prediction-distribution", label: "Distribution" },
  { id: "feature-attribution", label: "Attribution" },
  { id: "ab-testing", label: "A/B Testing" },
  { id: "custom-metrics", label: "Custom Metrics" },
]

export function DashboardTOC() {
  return (
    <nav aria-label="Dashboard sections" className="sticky top-16 z-30 -mx-4 px-4 mb-6">
      <div className="flex items-center gap-1 overflow-x-auto pb-2">
        {sections.map(({ id, label }) => (
          <button
            key={id}
            onClick={() => {
              const el = document.getElementById(id)
              if (el) {
                const top = el.offsetTop - 80
                window.scrollTo({ top, behavior: "smooth" })
              }
            }}
            className={cn(
              "flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-full whitespace-nowrap transition-all shrink-0",
              "text-muted-foreground hover:text-foreground hover:bg-muted/50 border border-transparent"
            )}
          >
            {label}
          </button>
        ))}
      </div>
    </nav>
  )
}