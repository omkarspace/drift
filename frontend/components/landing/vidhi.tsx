"use client";

import { motion } from "framer-motion";
import { CircleDot, MoveRight, Eye, ShieldCheck, Zap } from "lucide-react";

const steps = [
  {
    title: "1. The Inward Reflection",
    description: "Your pipeline makes an inference. Darpan silently captures the input, prediction, and context without blocking the critical path.",
    icon: Eye,
  },
  {
    title: "2. The Search for Truth",
    description: "The payload is analyzed against baseline schema, and evaluated for linguistic distortions like Toxicity and Hallucinations.",
    icon: CircleDot,
  },
  {
    title: "3. The Outward Protection",
    description: "Distortions trigger instant guardrails or lifecycle actions, ensuring only truth reaches your end users.",
    icon: ShieldCheck,
  },
];

export function Vidhi() {
  return (
    <section className="relative py-24 lg:py-32 overflow-hidden border-y border-border/40 bg-card/10">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="mx-auto max-w-2xl text-center mb-16">
          <motion.p
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            className="text-xs font-semibold uppercase tracking-[0.2em] text-[var(--gradient-start)]/80 mb-4"
          >
            Vidhi The Method
          </motion.p>
          <motion.h2
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-balance text-3xl font-bold tracking-tight sm:text-4xl"
          >
            How the Mirror Operates
          </motion.h2>
        </div>

        <div className="relative">
          {/* Connecting Line */}
          <div className="absolute top-1/2 left-0 right-0 h-px bg-gradient-to-r from-transparent via-border to-transparent hidden md:block -translate-y-1/2" />

          <div className="grid gap-12 md:grid-cols-3 md:gap-8 relative z-10">
            {steps.map((step, index) => {
              const Icon = step.icon;
              return (
                <motion.div
                  key={step.title}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.5, delay: index * 0.2 }}
                  className="flex flex-col items-center text-center group"
                >
                  <div className="relative mb-6 flex h-16 w-16 items-center justify-center rounded-full border border-border/80 bg-background shadow-sm transition-transform group-hover:scale-110">
                    <div className="absolute inset-0 rounded-full bg-[var(--gradient-start)]/5" />
                    <Icon className="h-6 w-6 text-[var(--gradient-start)]" />
                  </div>
                  
                  <h3 className="mb-3 text-lg font-semibold">{step.title}</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    {step.description}
                  </p>
                </motion.div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
