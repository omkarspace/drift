"use client";

import { Button } from "@/components/ui/button";
import { ArrowRight, Github, Sparkles } from "lucide-react";
import { motion } from "framer-motion";

export function CTA() {
  return (
    <section className="py-24 lg:py-32">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="relative overflow-hidden rounded-3xl border border-border/30 p-10 lg:p-16"
        >
          {/* Animated gradient background */}
          <div className="absolute inset-0 -z-10 bg-gradient-to-br from-[var(--gradient-start)]/10 via-[var(--gradient-mid)]/5 to-[var(--gradient-end)]/10" />
          
          {/* Gradient orbs */}
          <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
            <motion.div 
              className="absolute -top-20 -right-20 h-[350px] w-[350px] rounded-full opacity-[0.03] blur-[100px] dark:opacity-[0.05]"
              style={{ background: 'var(--gradient-mid)' }}
              animate={{ scale: [1, 1.2, 1] }}
              transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
            />
            <motion.div 
              className="absolute -bottom-20 -left-20 h-[300px] w-[300px] rounded-full opacity-[0.02] blur-[90px] dark:opacity-[0.04]"
              style={{ background: 'var(--gradient-start)' }}
              animate={{ scale: [1, 1.15, 1], x: [0, 20, 0] }}
              transition={{ duration: 10, repeat: Infinity, ease: "easeInOut", delay: 2 }}
            />
          </div>

          {/* Top gradient line */}
          <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[var(--gradient-mid)]/40 to-transparent" />
          
          <div className="relative mx-auto max-w-2xl text-center">
            <motion.div
              initial={{ scale: 0 }}
              whileInView={{ scale: 1 }}
              viewport={{ once: true }}
              transition={{ type: "spring", duration: 0.5 }}
              className="mx-auto mb-6 flex h-14 w-14 items-center justify-center rounded-2xl border border-[var(--gradient-start)]/20 shadow-lg shadow-[var(--gradient-start)]/10"
            >
              <Sparkles className="h-7 w-7 text-foreground/80" />
            </motion.div>

            <h2 className="text-balance text-3xl font-bold tracking-tight sm:text-4xl lg:text-5xl">
              Stop flying blind.{" "}
              <span className="gradient-text">Deploy your mirror.</span>
            </h2>
            <p className="mt-4 text-pretty text-muted-foreground sm:text-lg">
              Get started with Darpan in minutes. Correlate drift with LLM quality 
              and protect your production traffic with active guardrails.
            </p>
            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Button 
                size="lg" 
                className="group relative h-12 w-full overflow-hidden rounded-full px-8 text-white dark:text-black shadow-lg shadow-[var(--gradient-start)]/10 sm:w-auto hover:text-white"
              >
                <div className="absolute inset-0 bg-gradient-to-r from-[var(--gradient-start)] via-[var(--gradient-mid)] to-[var(--gradient-end)] animate-gradient" />
                <span className="relative flex items-center gap-2">
                  Deploy Your Mirror
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                </span>
              </Button>
              <Button 
                size="lg" 
                variant="outline" 
                className="h-12 w-full rounded-full border-border/50 px-6 sm:w-auto hover:bg-white/5 backdrop-blur-sm"
              >
                <Github className="mr-2 h-4 w-4" />
                Star on GitHub
              </Button>
            </div>
            <p className="mt-8 text-xs text-muted-foreground/60" style={{ fontFamily: 'var(--font-devanagari)' }}>
              दर्पण — Quality & Truth Reflected in ML
            </p>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
