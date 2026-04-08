"use client";

import { motion } from "framer-motion";

const integrations = [
  {
    name: "Prometheus",
    category: "Metrics",
    color: "oklch(0.65 0.2 25)",
    icon: (
      <svg viewBox="0 0 128 128" className="h-7 w-7" fill="currentColor">
        <path d="M64 6C32.3 6 6.5 31.8 6.5 63.5S32.3 121 64 121s57.5-25.8 57.5-57.5S95.7 6 64 6zm0 9c26.8 0 48.5 21.7 48.5 48.5S90.8 112 64 112 15.5 90.3 15.5 63.5 37.2 15 64 15zm-5 20v32h10V35H59zm0 38v10h10V73H59z" />
      </svg>
    ),
  },
  {
    name: "Grafana",
    category: "Dashboards",
    color: "oklch(0.65 0.18 45)",
    icon: (
      <svg viewBox="0 0 128 128" className="h-7 w-7" fill="currentColor">
        <circle cx="64" cy="64" r="52" strokeWidth="0" />
        <circle cx="64" cy="64" r="52" fill="none" stroke="currentColor" strokeWidth="8" />
        <path d="M64 24v40l24 24" stroke="currentColor" strokeWidth="8" strokeLinecap="round" fill="none" />
      </svg>
    ),
  },
  {
    name: "Slack",
    category: "Alerts",
    color: "oklch(0.7 0.15 150)",
    icon: (
      <svg viewBox="0 0 128 128" className="h-7 w-7" fill="currentColor">
        <path d="M27 80a13 13 0 010-26h13V67a13 13 0 01-13 13zM54 107a13 13 0 01-26 0V94h13a13 13 0 0113 13zM101 48a13 13 0 010 26H88V61a13 13 0 0113-13zM74 21a13 13 0 0126 0v13H87a13 13 0 01-13-13z" />
        <path d="M54 48H27a13 13 0 010-26h13V9a13 13 0 0114 0v39zM101 80H74V41a13 13 0 0114 0v26h13a13 13 0 010 27v-14z" opacity="0.4" />
      </svg>
    ),
  },
  {
    name: "PagerDuty",
    category: "Incidents",
    color: "oklch(0.65 0.22 25)",
    icon: (
      <svg viewBox="0 0 128 128" className="h-7 w-7" fill="currentColor">
        <rect x="44" y="8" width="40" height="80" rx="20" />
        <rect x="44" y="104" width="40" height="18" rx="9" />
      </svg>
    ),
  },
  {
    name: "OpenAI",
    category: "LLM",
    color: "oklch(0.55 0.0 0)",
    icon: (
      <svg viewBox="0 0 100 100" className="h-7 w-7" fill="currentColor">
        <path d="M50 5C25.1 5 5 25.1 5 50s20.1 45 45 45 45-20.1 45-45S74.9 5 50 5zm0 75c-16.6 0-30-13.4-30-30s13.4-30 30-30 30 13.4 30 30-13.4 30-30 30z" />
      </svg>
    ),
  },
  {
    name: "scikit-learn",
    category: "ML Framework",
    color: "oklch(0.65 0.18 220)",
    icon: (
      <svg viewBox="0 0 100 100" className="h-7 w-7" fill="currentColor">
        <path d="M50 10 L90 30 L90 70 L50 90 L10 70 L10 30 Z" strokeWidth="6" stroke="currentColor" fill="none" />
        <circle cx="50" cy="50" r="15" />
      </svg>
    ),
  },
  {
    name: "PyTorch",
    category: "ML Framework",
    color: "oklch(0.65 0.2 30)",
    icon: (
      <svg viewBox="0 0 100 100" className="h-7 w-7" fill="currentColor">
        <circle cx="50" cy="50" r="40" fill="none" stroke="currentColor" strokeWidth="8" />
        <path d="M50 15l20 35H30L50 15z" />
      </svg>
    ),
  },
  {
    name: "AWS SageMaker",
    category: "MLOps",
    color: "oklch(0.7 0.18 60)",
    icon: (
      <svg viewBox="0 0 100 100" className="h-7 w-7" fill="currentColor">
        <rect x="15" y="35" width="70" height="30" rx="6" />
        <rect x="30" y="20" width="40" height="20" rx="4" />
        <rect x="30" y="60" width="40" height="20" rx="4" />
      </svg>
    ),
  },
  {
    name: "Kafka",
    category: "Streaming",
    color: "oklch(0.55 0.0 0)",
    icon: (
      <svg viewBox="0 0 100 100" className="h-7 w-7" fill="currentColor">
        <circle cx="50" cy="20" r="12" />
        <circle cx="20" cy="70" r="12" />
        <circle cx="80" cy="70" r="12" />
        <path d="M50 32 L20 58 M50 32 L80 58" stroke="currentColor" strokeWidth="5" fill="none" />
      </svg>
    ),
  },
  {
    name: "PostgreSQL",
    category: "Database",
    color: "oklch(0.6 0.15 240)",
    icon: (
      <svg viewBox="0 0 100 100" className="h-7 w-7" fill="currentColor">
        <ellipse cx="50" cy="25" rx="35" ry="15" />
        <path d="M15 25 L15 75 Q15 90 50 90 Q85 90 85 75 L85 25" fill="none" stroke="currentColor" strokeWidth="8" />
        <ellipse cx="50" cy="25" rx="35" ry="15" fill="none" stroke="currentColor" strokeWidth="8" />
      </svg>
    ),
  },
  {
    name: "Vertex AI",
    category: "MLOps",
    color: "oklch(0.65 0.18 190)",
    icon: (
      <svg viewBox="0 0 100 100" className="h-7 w-7" fill="currentColor">
        <path d="M50 10 L85 70 H15 Z" />
      </svg>
    ),
  },
  {
    name: "GitHub Actions",
    category: "CI/CD",
    color: "oklch(0.55 0.01 280)",
    icon: (
      <svg viewBox="0 0 100 100" className="h-7 w-7" fill="currentColor">
        <circle cx="50" cy="50" r="38" fill="none" stroke="currentColor" strokeWidth="7" />
        <circle cx="50" cy="50" r="18" />
      </svg>
    ),
  },
];

export function Integrations() {
  return (
    <section id="integrations" className="relative overflow-hidden py-24 lg:py-32">
      {/* Background */}
      <div className="pointer-events-none absolute inset-0 -z-10">
        <div
          className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-[600px] w-[800px] rounded-full opacity-10 blur-[140px] dark:opacity-15"
          style={{ background: "oklch(0.6 0.2 160)" }}
        />
      </div>

      <div className="mx-auto max-w-6xl px-6">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="mx-auto max-w-2xl text-center mb-16"
        >
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground/60 mb-4">
            Ecosystem
          </p>
          <h2 className="text-balance text-3xl font-bold tracking-tight sm:text-4xl">
            Plugs into your existing stack
          </h2>
          <p className="mt-4 text-muted-foreground text-balance">
            Native integrations with the tools your team already uses.
            No rip-and-replace required.
          </p>
        </motion.div>

        {/* Integration grid */}
        <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-6 gap-3">
          {integrations.map((integration, i) => (
            <motion.div
              key={integration.name}
              initial={{ opacity: 0, scale: 0.9 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true, margin: "-20px" }}
              transition={{ duration: 0.35, delay: i * 0.04 }}
              className="group relative flex flex-col items-center justify-center gap-2.5 rounded-2xl border border-border/40 bg-background/60 p-4 text-center backdrop-blur-sm transition-all duration-200 hover:border-border/80 hover:bg-background hover:-translate-y-0.5 hover:shadow-md cursor-default"
            >
              {/* Icon */}
              <div
                className="flex items-center justify-center opacity-60 group-hover:opacity-100 transition-opacity duration-200"
                style={{ color: integration.color }}
              >
                {integration.icon}
              </div>

              {/* Name */}
              <div>
                <p className="text-[11px] font-semibold text-foreground/80 leading-tight">
                  {integration.name}
                </p>
                <p className="text-[9px] text-muted-foreground/50 mt-0.5 uppercase tracking-wide">
                  {integration.category}
                </p>
              </div>
            </motion.div>
          ))}
        </div>

        {/* Bottom CTA */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5, delay: 0.4 }}
          className="mt-12 text-center"
        >
          <p className="text-sm text-muted-foreground">
            + REST API & Webhooks for any custom integration
          </p>
        </motion.div>
      </div>
    </section>
  );
}
