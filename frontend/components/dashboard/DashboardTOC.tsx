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
    <nav aria-label="Dashboard sections" className="sticky top-16 z-30 -mx-4 px-4 mb-8">
      <div className="flex items-center gap-3 overflow-x-auto pb-4 no-scrollbar">
        {sections.map(({ id, label }) => (
          <button
            key={id}
            onClick={() => {
              const el = document.getElementById(id)
              if (el) {
                const top = el.offsetTop - 100
                window.scrollTo({ top, behavior: "smooth" })
              }
            }}
            className={cn(
              "flex items-center gap-2 px-5 py-2.5 text-[10px] font-black uppercase tracking-[0.2em] rounded-xl whitespace-nowrap transition-all duration-300 shrink-0",
              "glass-mild border border-border/10 text-muted-foreground hover:text-primary hover:border-primary/30 hover:shadow-lg hover:shadow-primary/5 active:scale-95"
            )}
          >
            {label}
          </button>
        ))}
      </div>
    </nav>
  )
}