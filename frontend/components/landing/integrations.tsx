"use client";

import { motion } from "framer-motion";

const integrations = [
  { name: "Prometheus", category: "Metrics", gradient: "from-red-500/80 to-orange-500/80" },
  { name: "Grafana", category: "Dashboards", gradient: "from-orange-500/80 to-amber-500/80" },
  { name: "Slack", category: "Alerts", gradient: "from-emerald-500/80 to-green-500/80" },
  { name: "PagerDuty", category: "Incidents", gradient: "from-green-500/80 to-emerald-500/80" },
  { name: "OpenAI", category: "LLM", gradient: "from-neutral-400/80 to-neutral-600/80" },
  { name: "scikit-learn", category: "ML Framework", gradient: "from-blue-500/80 to-indigo-500/80" },
  { name: "PyTorch", category: "ML Framework", gradient: "from-rose-500/80 to-red-500/80" },
  { name: "SageMaker", category: "MLOps", gradient: "from-amber-500/80 to-yellow-500/80" },
  { name: "Kafka", category: "Streaming", gradient: "from-neutral-500/80 to-neutral-700/80" },
  { name: "PostgreSQL", category: "Database", gradient: "from-blue-600/80 to-indigo-600/80" },
  { name: "Vertex AI", category: "MLOps", gradient: "from-cyan-500/80 to-blue-500/80" },
  { name: "GitHub Actions", category: "CI/CD", gradient: "from-violet-500/80 to-purple-500/80" },
];

export function Integrations() {
  return (
    <section id="integrations" className="relative overflow-hidden py-24 lg:py-32">
      {/* Background */}
      <div className="pointer-events-none absolute inset-0 -z-10">
        <div
          className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-[600px] w-[800px] rounded-full opacity-8 blur-[140px] dark:opacity-12"
          style={{ background: "oklch(0.6 0.2 160)" }}
        />
      </div>

      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="mx-auto max-w-2xl text-center mb-14 sm:mb-16"
        >
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground/60 mb-4">
            Ecosystem
          </p>
          <h2 className="text-balance text-3xl font-bold tracking-tight sm:text-4xl lg:text-5xl">
            Plugs into your{" "}
            <span className="gradient-text">existing stack</span>
          </h2>
          <p className="mt-4 text-muted-foreground text-balance sm:text-lg">
            Native integrations with the tools your team already uses.
            No rip-and-replace required.
          </p>
        </motion.div>

        {/* Integration grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
          {integrations.map((integration, i) => (
            <motion.div
              key={integration.name}
              initial={{ opacity: 0, scale: 0.9 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true, margin: "-20px" }}
              transition={{ duration: 0.35, delay: i * 0.04 }}
              className="group relative flex flex-col items-center justify-center gap-3 rounded-2xl border border-border/30 bg-card/20 p-5 text-center backdrop-blur-sm transition-all duration-300 hover:border-border/60 hover:bg-card/40 hover:-translate-y-1 hover:shadow-lg cursor-default"
            >
              {/* Glow on hover */}
              <div className={`absolute -top-8 left-1/2 -translate-x-1/2 h-16 w-16 rounded-full bg-gradient-to-br ${integration.gradient} opacity-0 blur-[30px] group-hover:opacity-30 transition-opacity duration-500`} />
              
              {/* Icon circle with gradient */}
              <div className={`relative flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br ${integration.gradient} shadow-lg transition-transform duration-300 group-hover:scale-110`}>
                <span className="text-sm font-black text-white">
                  {integration.name.charAt(0)}
                </span>
              </div>

              {/* Name */}
              <div>
                <p className="text-xs font-semibold text-foreground/80 leading-tight">
                  {integration.name}
                </p>
                <p className="text-[9px] text-muted-foreground/50 mt-0.5 uppercase tracking-wider">
                  {integration.category}
                </p>
              </div>
            </motion.div>
          ))}
        </div>

        {/* Bottom note */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5, delay: 0.4 }}
          className="mt-10 text-center"
        >
          <p className="text-sm text-muted-foreground">
            + REST API & Webhooks for any custom integration
          </p>
        </motion.div>
      </div>
    </section>
  );
}
