"use client";

import { Button } from "@/components/ui/button";
import { Check, ArrowRight } from "lucide-react";
import { motion } from "framer-motion";

const plans = [
  {
    name: "Open Source",
    price: "Free",
    description: "Self-hosted, full control.",
    features: [
      "Unlimited models",
      "Docker Compose setup",
      "Grafana dashboards",
      "Slack alerts",
      "Community support",
    ],
    cta: "View on GitHub",
    highlighted: false,
  },
  {
    name: "Cloud",
    price: "$99",
    description: "Managed infrastructure.",
    features: [
      "Everything in Open Source",
      "Hosted Prometheus & Grafana",
      "LLM cost tracking",
      "Team collaboration",
      "Priority support",
      "99.9% SLA",
    ],
    cta: "Start free trial",
    highlighted: true,
  },
  {
    name: "Enterprise",
    price: "Custom",
    description: "For large ML teams.",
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
  },
];

export function Pricing() {
  return (
    <section id="pricing" className="relative py-24 lg:py-32">
      {/* Background gradient */}
      <div className="pointer-events-none absolute inset-0 -z-10">
        <div 
          className="absolute top-0 left-1/4 h-[500px] w-[500px] rounded-full opacity-15 blur-[120px] dark:opacity-20"
          style={{ background: 'oklch(0.6 0.18 180)' }}
        />
        <div 
          className="absolute bottom-0 right-1/4 h-[400px] w-[400px] rounded-full opacity-15 blur-[100px] dark:opacity-20"
          style={{ background: 'oklch(0.55 0.2 220)' }}
        />
      </div>

      <div className="mx-auto max-w-6xl px-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="mx-auto max-w-xl text-center"
        >
          <h2 className="text-balance text-3xl font-semibold tracking-tight sm:text-4xl">
            Start free, scale with confidence
          </h2>
          <p className="mt-4 text-pretty text-muted-foreground">
            Open source at heart. Cloud when you need it.
          </p>
        </motion.div>
        <div className="mt-16 grid gap-4 lg:grid-cols-3">
          {plans.map((plan, index) => (
            <motion.div
              key={plan.name}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.4, delay: index * 0.1 }}
              className={`relative overflow-hidden rounded-2xl border p-6 transition-all ${
                plan.highlighted
                  ? "border-emerald-500/30 bg-card/60 shadow-lg shadow-emerald-500/5"
                  : "border-border/40 bg-card/30"
              }`}
            >
              {/* Gradient decoration for highlighted plan */}
              {plan.highlighted && (
                <div className="pointer-events-none absolute inset-0 -z-10">
                  <div 
                    className="absolute -top-32 -right-32 h-64 w-64 rounded-full opacity-25 blur-[80px]"
                    style={{ background: 'oklch(0.65 0.2 170)' }}
                  />
                </div>
              )}
              
              {plan.highlighted && (
                <div className="absolute -top-px left-8 right-8 h-px bg-gradient-to-r from-transparent via-emerald-500/50 to-transparent" />
              )}
              
              <div>
                <h3 className="text-sm font-medium text-muted-foreground">{plan.name}</h3>
                <div className="mt-3 flex items-baseline gap-1">
                  <span className="text-4xl font-semibold tracking-tight">
                    {plan.price}
                  </span>
                  {plan.price !== "Free" && plan.price !== "Custom" && (
                    <span className="text-sm text-muted-foreground">/month</span>
                  )}
                </div>
                <p className="mt-2 text-sm text-muted-foreground">
                  {plan.description}
                </p>
              </div>
              <ul className="mt-6 space-y-2.5">
                {plan.features.map((feature) => (
                  <li key={feature} className="flex items-start gap-2.5 text-sm">
                    <Check className={`mt-0.5 h-4 w-4 shrink-0 ${plan.highlighted ? 'text-emerald-500' : 'text-foreground/50'}`} />
                    <span className="text-muted-foreground">{feature}</span>
                  </li>
                ))}
              </ul>
              <Button
                className={`group mt-6 w-full rounded-full ${
                  plan.highlighted
                    ? "bg-gradient-to-r from-emerald-500 to-cyan-500 text-white hover:opacity-90"
                    : "bg-secondary text-secondary-foreground hover:bg-secondary/80"
                }`}
              >
                {plan.cta}
                <ArrowRight className="ml-1.5 h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
              </Button>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
