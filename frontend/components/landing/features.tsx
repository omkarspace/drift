"use client";

import { Activity, Shield, Sparkles, Zap, Brain, Eye, Layers, ArrowRight } from "lucide-react";
import { motion } from "framer-motion";

const features = [
  {
    icon: Activity,
    title: "Cross-Modal Analytics",
    description:
      "First-of-its-kind correlation between tabular drift and LLM quality. See exactly how a shift in user demographics affects your RAG pipeline.",
    color: "from-emerald-500 to-teal-500",
    bg: "bg-emerald-500/10",
    iconColor: "text-emerald-400",
    span: "lg:col-span-2",
  },
  {
    icon: Shield,
    title: "Active Guardrails",
    description:
      "Real-time OOD and safety checks that block suspicious inferences before they reach your users. Not monitoring — protecting.",
    color: "from-violet-500 to-purple-500",
    bg: "bg-violet-500/10",
    iconColor: "text-violet-400",
    span: "lg:col-span-1",
  },
  {
    icon: Zap,
    title: "Sub-10ms Overhead",
    description:
      "Async event capture with zero impact on inference latency. Monitor everything without sacrificing performance.",
    color: "from-amber-500 to-orange-500",
    bg: "bg-amber-500/10",
    iconColor: "text-amber-400",
    span: "lg:col-span-1",
  },
  {
    icon: Brain,
    title: "AI-Powered Insights",
    description:
      "Automatic root cause analysis correlates drift events with model degradation. Get actionable fix suggestions, not just alerts.",
    color: "from-indigo-500 to-blue-500",
    bg: "bg-indigo-500/10",
    iconColor: "text-indigo-400",
    span: "lg:col-span-2",
  },
  {
    icon: Sparkles,
    title: "Lifecycle Automation",
    description:
      "Automatic retraining triggers via GitHub Actions. When Darpan sees a drift, it kicks off the fix — no human intervention required.",
    color: "from-cyan-500 to-blue-500",
    bg: "bg-cyan-500/10",
    iconColor: "text-cyan-400",
    span: "lg:col-span-1",
  },
  {
    icon: Eye,
    title: "LLM Observability",
    description:
      "Full token-level cost tracking, hallucination detection, and prompt quality scoring for any OpenAI, Anthropic, or custom LLM deployment.",
    color: "from-rose-500 to-pink-500",
    bg: "bg-rose-500/10",
    iconColor: "text-rose-400",
    span: "lg:col-span-1",
  },
  {
    icon: Layers,
    title: "One-Line SDK",
    description:
      "The @monitor decorator wraps any sklearn, PyTorch, or custom model. Full observability coverage in minutes, not weeks.",
    color: "from-teal-500 to-emerald-500",
    bg: "bg-teal-500/10",
    iconColor: "text-teal-400",
    span: "lg:col-span-1",
  },
];

export function Features() {
  return (
    <section id="features" className="relative py-24 lg:py-32 overflow-hidden">
      {/* Background effects */}
      <div className="pointer-events-none absolute inset-0 -z-10">
        <motion.div 
          className="absolute top-1/2 left-1/2 h-[800px] w-[1000px] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-10 blur-[160px] dark:opacity-15"
          style={{ background: 'oklch(0.55 0.22 265)' }}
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
            className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground/60 mb-4"
          >
            The Mirror Differential
          </motion.p>
          <h2 className="text-balance text-3xl font-bold tracking-tight sm:text-4xl lg:text-5xl">
            Everything your ML stack is{" "}
            <span className="gradient-text">missing</span>
          </h2>
          <p className="mt-4 text-pretty text-muted-foreground sm:text-lg">
            Not just alerts — intelligence. Darpan correlates signals across your entire ML lifecycle.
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
