"use client";

import { Activity, TrendingDown, Gauge, AlertTriangle, Brain, Sparkles } from "lucide-react";
import { motion } from "framer-motion";

const features = [
  {
    icon: Activity,
    title: "Data Drift Detection",
    description:
      "Detect distribution shifts in input features using Population Stability Index (PSI) and per-feature analysis.",
    color: "emerald",
  },
  {
    icon: TrendingDown,
    title: "Concept Drift Monitoring",
    description:
      "Track changes in the relationship between features and target. Catch accuracy decay before it impacts users.",
    color: "cyan",
  },
  {
    icon: Gauge,
    title: "Health Score (0-100)",
    description:
      "Composite metric with drift, accuracy, and alert deductions. Plain English dashboard for non-technical stakeholders.",
    color: "blue",
  },
  {
    icon: AlertTriangle,
    title: "14 Prometheus Alert Rules",
    description:
      "Pre-configured alerting with Slack, Email, and PagerDuty support. Multi-channel notifications when thresholds cross.",
    color: "amber",
  },
  {
    icon: Brain,
    title: "LLM Monitoring",
    description:
      "Track OpenAI, Anthropic costs, latency (P50, P95, P99), and quality indicators. Full provider support.",
    color: "violet",
  },
  {
    icon: Sparkles,
    title: "AI Recommendations",
    description:
      "Automated action items ranked by priority and impact. Smart suggestions for model retraining and tuning.",
    color: "rose",
  },
];

const colorMap: Record<string, string> = {
  emerald: "oklch(0.65 0.2 160)",
  cyan: "oklch(0.65 0.15 200)",
  blue: "oklch(0.6 0.2 250)",
  amber: "oklch(0.75 0.18 80)",
  violet: "oklch(0.6 0.22 280)",
  rose: "oklch(0.65 0.2 10)",
};

export function Features() {
  return (
    <section id="features" className="relative py-24 lg:py-32">
      {/* Subtle background gradient */}
      <div className="pointer-events-none absolute inset-0 -z-10">
        <div 
          className="absolute top-1/2 left-1/2 h-[800px] w-[1000px] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-15 blur-[150px] dark:opacity-20"
          style={{ background: 'oklch(0.6 0.15 200)' }}
        />
      </div>
      
      <div className="mx-auto max-w-6xl px-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="mx-auto max-w-2xl text-center"
        >
          <h2 className="text-balance text-3xl font-semibold tracking-tight sm:text-4xl">
            Complete ML Observability Stack
          </h2>
          <p className="mt-4 text-pretty text-muted-foreground">
            Built with FastAPI, Evidently AI, Prometheus, and Grafana. 
            Production-ready from day one.
          </p>
        </motion.div>
        <div className="mt-16 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((feature, index) => (
            <motion.div
              key={feature.title}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.4, delay: index * 0.08 }}
              className="group relative overflow-hidden rounded-2xl border border-border/40 bg-card/30 p-6 backdrop-blur-sm transition-all duration-300 hover:border-border/60 hover:bg-card/50"
            >
              {/* Hover gradient effect */}
              <div className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100">
                <div 
                  className="absolute -top-20 -right-20 h-40 w-40 rounded-full blur-[60px]"
                  style={{ background: `${colorMap[feature.color]}`, opacity: 0.15 }}
                />
              </div>
              
              <div className="relative">
                <div 
                  className="flex h-10 w-10 items-center justify-center rounded-xl transition-colors"
                  style={{ background: `color-mix(in oklch, ${colorMap[feature.color]} 15%, transparent)` }}
                >
                  <feature.icon 
                    className="h-5 w-5" 
                    style={{ color: colorMap[feature.color] }}
                  />
                </div>
                <h3 className="mt-4 text-base font-medium">{feature.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {feature.description}
                </p>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
