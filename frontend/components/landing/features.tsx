"use client";

import { Activity, Shield, Sparkles, Zap, Brain, Eye, Layers, ArrowRight } from "lucide-react";
import { motion } from "framer-motion";

const features = [
  {
    icon: Activity,
    title: "Drishti (Vision)",
    description: "Deep, cross-modal observability natively integrating tabular data drift with LLM linguistic quality.",
    color: "from-[var(--gradient-start)] to-[var(--gradient-end)]",
    bg: "bg-white/5 dark:bg-white/10",
    iconColor: "text-[var(--gradient-mid)]",
    span: "lg:col-span-2",
  },
  {
    icon: Shield,
    title: "Viveka (Discernment)",
    description: "Real-time OOD and distortion checks that act as an active guardrail against hallucinations and PII leaks.",
    color: "from-[var(--gradient-mid)] to-[var(--gradient-start)]",
    bg: "bg-white/5 dark:bg-white/10",
    iconColor: "text-[var(--gradient-start)]",
    span: "lg:col-span-1",
  },
  {
    icon: Zap,
    title: "Sub-10ms Overhead",
    description: "Async event capture architecture engineered to exert zero impact on inference latency.",
    color: "from-[var(--gradient-end)] to-[var(--gradient-mid)]",
    bg: "bg-white/5 dark:bg-white/10",
    iconColor: "text-[var(--gradient-end)]",
    span: "lg:col-span-1",
  },
  {
    icon: Brain,
    title: "Pramana (Validation)",
    description: "Root cause analysis that isolates the exact token or feature that distorted your baseline.",
    color: "from-[var(--gradient-mid)] to-[var(--gradient-end)]",
    bg: "bg-white/5 dark:bg-white/10",
    iconColor: "text-[var(--gradient-start)]",
    span: "lg:col-span-2",
  },
  {
    icon: Sparkles,
    title: "Kala (Lifecycle)",
    description: "Automatic retraining triggers. When the mirror detects a fracture, the pipeline heals it.",
    color: "from-[var(--gradient-start)] to-[var(--gradient-mid)]",
    bg: "bg-white/5 dark:bg-white/10",
    iconColor: "text-[var(--gradient-mid)]",
    span: "lg:col-span-1",
  },
  {
    icon: Eye,
    title: "LLM Observability",
    description: "Full token-level telemetry encompassing Cost, Toxicity, and AI Refusal metrics.",
    color: "from-[var(--gradient-end)] to-[var(--gradient-start)]",
    bg: "bg-white/5 dark:bg-white/10",
    iconColor: "text-[var(--gradient-end)]",
    span: "lg:col-span-1",
  },
  {
    icon: Layers,
    title: "Sutra SDK",
    description: "A single @reflect decorator seamlessly intertwines with any PyTorch, Sklearn, or LLM wrapper.",
    color: "from-[var(--gradient-mid)] to-[var(--gradient-end)]",
    bg: "bg-white/5 dark:bg-white/10",
    iconColor: "text-[var(--gradient-mid)]",
    span: "lg:col-span-1",
  },
];

export function Features() {
  return (
    <section id="features" className="relative py-24 lg:py-32 overflow-hidden">
      {/* Background effects */}
      <div className="pointer-events-none absolute inset-0 -z-10">
        <motion.div 
          className="absolute top-1/2 left-1/2 h-[800px] w-[1000px] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-[0.02] blur-[160px] dark:opacity-[0.03]"
          style={{ background: 'var(--gradient-mid)' }}
          animate={{ scale: [1, 1.1, 1], rotate: [0, 10, 0] }}
          transition={{ duration: 20, repeat: Infinity, ease: "easeInOut" }}
        />
      </div>
      
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="mx-auto max-w-2xl text-center"
        >
          <motion.p
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            className="text-xs font-semibold uppercase tracking-[0.2em] text-[var(--gradient-start)]/80 mb-4"
          >
            Sastra The Architecture
          </motion.p>
          <h2 className="text-balance text-3xl font-bold tracking-tight sm:text-4xl lg:text-5xl">
            Everything your ML stack is{" "}
            <span className="gradient-text italic opacity-90">lacking</span>
          </h2>
          <p className="mt-4 text-pretty text-muted-foreground sm:text-lg">
            A philosophical alignment of metrics. Darpan isolates noise, uncovers distortions, and preserves truth.
          </p>
        </motion.div>

        {/* Bento Grid */}
        <div className="mt-14 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 sm:mt-16">
          {features.map((feature, index) => {
            const Icon = feature.icon;
            return (
              <motion.div
                key={feature.title}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-40px" }}
                transition={{ duration: 0.5, delay: index * 0.06 }}
                className={`group relative overflow-hidden rounded-2xl border border-border/30 bg-card/20 p-6 backdrop-blur-sm transition-all duration-500 hover:border-border/60 hover:bg-card/40 hover:-translate-y-1 ${feature.span}`}
              >
                {/* Hover gradient glow */}
                <div className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-500 group-hover:opacity-100">
                  <div 
                    className={`absolute -top-24 -right-24 h-48 w-48 rounded-full bg-gradient-to-br ${feature.color} blur-[80px] opacity-20`}
                  />
                </div>
                
                {/* Top accent line */}
                <div className={`absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent ${feature.color.replace('from-', 'via-').split(' ')[0]} to-transparent opacity-0 group-hover:opacity-50 transition-opacity duration-500`} />
                
                <div className="relative">
                  {/* Icon */}
                  <div className={`inline-flex h-11 w-11 items-center justify-center rounded-xl ${feature.bg} transition-all duration-300 group-hover:scale-110`}>
                    <Icon className={`h-5 w-5 ${feature.iconColor}`} />
                  </div>
                  
                  {/* Content */}
                  <h3 className="mt-4 text-base font-semibold tracking-tight sm:text-lg">
                    {feature.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground sm:text-[15px]">
                    {feature.description}
                  </p>

                  {/* Learn more link */}
                  <div className="mt-4 flex items-center gap-1 text-xs font-medium text-muted-foreground/60 opacity-0 translate-y-2 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-300">
                    Learn more <ArrowRight className="h-3 w-3" />
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
