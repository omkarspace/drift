"use client";

import { Button } from "@/components/ui/button";
import { Check, ArrowRight, Sparkles } from "lucide-react";
import { motion } from "framer-motion";

const plans = [
  {
    name: "Open Source",
    price: "Free",
    period: "",
    description: "Self-hosted, full control. Perfect for indie hackers and small teams.",
    features: [
      "Unlimited models",
      "Docker Compose setup",
      "Grafana dashboards",
      "Slack alerts",
      "Community support",
    ],
    cta: "View on GitHub",
    highlighted: false,
    gradient: "",
  },
  {
    name: "Cloud",
    price: "$99",
    period: "/month",
    description: "Managed infrastructure. Zero DevOps, maximum insight.",
    features: [
      "Everything in Open Source",
      "Hosted Prometheus & Grafana",
      "LLM cost tracking",
      "Team collaboration",
      "Cross-modal analytics",
      "Priority support",
      "99.9% SLA",
    ],
    cta: "Start free trial",
    highlighted: true,
    gradient: "from-[var(--gradient-start)] via-[var(--gradient-mid)] to-[var(--gradient-end)]",
  },
  {
    name: "Enterprise",
    price: "Custom",
    period: "",
    description: "For large ML teams with advanced compliance needs.",
    features: [
      "Everything in Cloud",
      "Kubernetes deployment",
      "SSO & RBAC",
      "Custom integrations",
      "Dedicated support",
      "On-premise option",
    ],
    cta: "Contact sales",
    highlighted: false,
    gradient: "",
  },
];

export function Pricing() {
  return (
    <section id="pricing" className="relative py-24 lg:py-32 overflow-hidden">
      {/* Background */}
      <div className="pointer-events-none absolute inset-0 -z-10">
        <div 
          className="absolute top-0 left-1/4 h-[500px] w-[500px] rounded-full opacity-10 blur-[120px] dark:opacity-15"
          style={{ background: 'oklch(0.6 0.18 180)' }}
        />
        <div 
          className="absolute bottom-0 right-1/4 h-[400px] w-[400px] rounded-full opacity-10 blur-[100px] dark:opacity-15"
          style={{ background: 'oklch(0.55 0.2 260)' }}
        />
      </div>

      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="mx-auto max-w-xl text-center"
        >
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground/60 mb-4">
            Pricing
          </p>
          <h2 className="text-balance text-3xl font-bold tracking-tight sm:text-4xl lg:text-5xl">
            Start free, scale with{" "}
            <span className="gradient-text">confidence</span>
          </h2>
          <p className="mt-4 text-pretty text-muted-foreground sm:text-lg">
            Open source at heart. Cloud when you need it.
          </p>
        </motion.div>

        <div className="mt-14 grid gap-4 lg:grid-cols-3 sm:mt-16">
          {plans.map((plan, index) => (
            <motion.div
              key={plan.name}
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: index * 0.1 }}
              className={`group relative overflow-hidden rounded-2xl border p-6 transition-all duration-500 hover:-translate-y-1 sm:p-8 ${
                plan.highlighted
                  ? "border-[var(--gradient-start)]/30 bg-card/40 shadow-lg shadow-[var(--gradient-start)]/5"
                  : "border-border/30 bg-card/20 hover:border-border/50"
              }`}
            >
              {/* Animated gradient border for highlighted */}
              {plan.highlighted && (
                <>
                  <div className="absolute inset-0 -z-10 rounded-2xl bg-gradient-to-br from-[var(--gradient-start)]/10 via-[var(--gradient-mid)]/5 to-[var(--gradient-end)]/10" />
                  <div className="absolute -top-px left-8 right-8 h-px bg-gradient-to-r from-transparent via-[var(--gradient-mid)]/50 to-transparent" />
                  <div className="absolute top-4 right-4">
                    <span className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-[var(--gradient-start)] to-[var(--gradient-mid)] px-2.5 py-0.5 text-[10px] font-semibold text-white dark:text-black">
                      <Sparkles className="h-2.5 w-2.5" />
                      Popular
                    </span>
                  </div>
                </>
              )}
              
              <div>
                <h3 className="text-sm font-semibold text-muted-foreground">{plan.name}</h3>
                <div className="mt-4 flex items-baseline gap-1">
                  <span className="text-4xl font-black tracking-tight sm:text-5xl">
                    {plan.price}
                  </span>
                  {plan.period && (
                    <span className="text-sm text-muted-foreground">{plan.period}</span>
                  )}
                </div>
                <p className="mt-2 text-sm text-muted-foreground">{plan.description}</p>
              </div>

              <ul className="mt-8 space-y-3">
                {plan.features.map((feature) => (
                  <li key={feature} className="flex items-start gap-3 text-sm">
                    <div className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${
                      plan.highlighted 
                        ? "bg-[var(--gradient-start)]/15 text-[var(--gradient-mid)]" 
                        : "bg-muted text-foreground/40"
                    }`}>
                      <Check className="h-3 w-3" />
                    </div>
                    <span className="text-muted-foreground">{feature}</span>
                  </li>
                ))}
              </ul>

              <Button
                className={`group/btn mt-8 w-full rounded-full h-11 ${
                  plan.highlighted
                    ? "relative overflow-hidden text-white dark:text-black shadow-lg shadow-[var(--gradient-start)]/20 hover:text-white"
                    : "bg-secondary text-secondary-foreground hover:bg-secondary/80"
                }`}
              >
                {plan.highlighted && (
                  <div className="absolute inset-0 bg-gradient-to-r from-[var(--gradient-start)] via-[var(--gradient-mid)] to-[var(--gradient-end)] animate-gradient" />
                )}
                <span className="relative flex items-center gap-1.5">
                  {plan.cta}
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover/btn:translate-x-0.5" />
                </span>
              </Button>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
