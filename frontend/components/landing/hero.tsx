"use client";

import { Button } from "@/components/ui/button";
import { ArrowRight, Activity, Play, Terminal } from "lucide-react";
import { motion } from "framer-motion";

export function Hero() {
  return (
    <section className="noise-texture relative min-h-[100dvh] overflow-hidden pt-16 sm:pt-20">
      {/* Gaussian blur gradient orbs */}
      <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
        {/* Primary orb - top right */}
        <div 
          className="absolute -top-32 -right-32 h-[400px] w-[400px] animate-blob rounded-full opacity-30 blur-[100px] sm:h-[600px] sm:w-[600px] sm:blur-[140px] dark:opacity-40"
          style={{ background: 'oklch(0.65 0.22 180)' }}
        />
        {/* Secondary orb - left */}
        <div 
          className="absolute top-1/3 -left-32 h-[350px] w-[350px] animate-float-slow rounded-full opacity-25 blur-[90px] sm:h-[500px] sm:w-[500px] sm:blur-[120px] dark:opacity-35"
          style={{ background: 'oklch(0.6 0.2 200)', animationDelay: '-3s' }}
        />
        {/* Tertiary orb - bottom */}
        <div 
          className="absolute -bottom-32 right-1/4 h-[300px] w-[300px] animate-pulse-glow rounded-full opacity-20 blur-[80px] sm:h-[450px] sm:w-[450px] sm:blur-[110px] dark:opacity-30"
          style={{ background: 'oklch(0.55 0.18 240)', animationDelay: '-5s' }}
        />
        {/* Small accent orb */}
        <div 
          className="absolute top-1/2 right-1/4 hidden h-[200px] w-[200px] animate-float rounded-full opacity-25 blur-[70px] sm:block dark:opacity-35"
          style={{ background: 'oklch(0.7 0.15 160)', animationDelay: '-2s' }}
        />
        
        {/* Grid texture overlay */}
        <div className="grid-texture absolute inset-0" />
      </div>

      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="flex min-h-[calc(100dvh-4rem)] flex-col items-center justify-center py-12 sm:min-h-[calc(100vh-5rem)] sm:py-16">
          {/* Badge */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            className="mb-6 sm:mb-8"
          >
            <div className="glass group inline-flex cursor-default items-center gap-2 rounded-full border border-border/50 px-3 py-1.5 text-xs sm:gap-2.5 sm:px-4 sm:py-2 sm:text-sm">
              <Activity className="h-3 w-3 text-emerald-500 sm:h-3.5 sm:w-3.5" />
              <span className="text-muted-foreground">
                v2.1 - LLM Monitoring
              </span>
              <ArrowRight className="h-2.5 w-2.5 text-muted-foreground sm:h-3 sm:w-3" />
            </div>
          </motion.div>

          {/* Main heading */}
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
            className="text-balance text-center text-4xl font-semibold tracking-tight sm:text-5xl md:text-6xl lg:text-7xl"
          >
            ML Monitoring
            <br />
            <span className="gradient-text">Made Simple</span>
          </motion.h1>

          {/* Subtitle */}
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className="mt-4 max-w-xl px-4 text-pretty text-center text-base text-muted-foreground sm:mt-6 sm:max-w-2xl sm:px-0 sm:text-lg"
          >
            Monitor data drift, concept drift, accuracy decay, and data quality in real-time.
            Grafana dashboards and Slack alerts included.
          </motion.p>

          {/* CTA Buttons */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.3, ease: [0.22, 1, 0.36, 1] }}
            className="mt-8 flex w-full flex-col items-center gap-3 px-4 sm:mt-10 sm:w-auto sm:flex-row sm:px-0"
          >
            <Button 
              size="lg" 
              className="group h-11 w-full rounded-full bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-500 px-6 text-sm font-medium text-white shadow-lg shadow-emerald-500/20 transition-all hover:shadow-xl hover:shadow-emerald-500/30 sm:h-12 sm:w-auto sm:px-7"
            >
              Start Monitoring
              <ArrowRight className="ml-2 h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </Button>
            <Button
              size="lg"
              variant="outline"
              className="glass group h-11 w-full rounded-full border-border/50 px-6 text-sm font-medium sm:h-12 sm:w-auto"
            >
              <Play className="mr-2 h-4 w-4" />
              Try Demo Mode
            </Button>
          </motion.div>

          {/* Stats row */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.35, ease: [0.22, 1, 0.36, 1] }}
            className="mt-10 flex flex-wrap items-center justify-center gap-4 text-xs text-muted-foreground sm:mt-12 sm:gap-8 sm:text-sm"
          >
            <div className="flex items-center gap-2">
              <div className="h-1.5 w-1.5 rounded-full bg-emerald-500 sm:h-2 sm:w-2" />
              <span>14 Alert Rules</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="h-1.5 w-1.5 rounded-full bg-cyan-500 sm:h-2 sm:w-2" />
              <span>Health Score 0-100</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="h-1.5 w-1.5 rounded-full bg-blue-500 sm:h-2 sm:w-2" />
              <span>Python SDK</span>
            </div>
          </motion.div>

          {/* Code preview */}
          <motion.div
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.4, ease: [0.22, 1, 0.36, 1] }}
            className="mt-12 w-full max-w-3xl px-4 sm:mt-16 sm:px-0"
          >
            <div className="glass-strong relative overflow-hidden rounded-xl border border-border/40 shadow-2xl shadow-black/10 sm:rounded-2xl dark:shadow-black/30">
              {/* Gradient line at top */}
              <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-emerald-500/60 to-transparent" />
              
              {/* Window chrome */}
              <div className="flex items-center justify-between border-b border-border/40 px-3 py-2.5 sm:px-4 sm:py-3">
                <div className="flex gap-1.5">
                  <div className="h-2 w-2 rounded-full bg-foreground/20 sm:h-2.5 sm:w-2.5" />
                  <div className="h-2 w-2 rounded-full bg-foreground/20 sm:h-2.5 sm:w-2.5" />
                  <div className="h-2 w-2 rounded-full bg-foreground/20 sm:h-2.5 sm:w-2.5" />
                </div>
                <div className="flex items-center gap-1.5 font-mono text-[10px] text-muted-foreground/60 sm:text-xs">
                  <Terminal className="h-3 w-3" />
                  monitor.py
                </div>
                <div className="w-10 sm:w-12" />
              </div>
              
              {/* Code content */}
              <div className="overflow-x-auto p-4 sm:p-5">
                <pre className="font-mono text-xs leading-relaxed sm:text-sm">
                  <code>
                    <span className="text-muted-foreground/50">{"# pip install drift-sdk"}</span>
                    {"\n\n"}
                    <span className="text-cyan-600 dark:text-cyan-400">from</span>
                    <span className="text-foreground/90"> drift_sdk </span>
                    <span className="text-cyan-600 dark:text-cyan-400">import</span>
                    <span className="text-foreground/80"> DriftClient, monitor</span>
                    {"\n\n"}
                    <span className="text-foreground/90">client </span>
                    <span className="text-foreground/50">= </span>
                    <span className="text-foreground/90">DriftClient</span>
                    <span className="text-foreground/50">(</span>
                    <span className="text-emerald-600 dark:text-emerald-400">{'"http://localhost:8000"'}</span>
                    <span className="text-foreground/50">)</span>
                    {"\n\n"}
                    <span className="text-cyan-600 dark:text-cyan-400">@monitor</span>
                    <span className="text-foreground/50">(</span>
                    <span className="text-foreground/70">model_id</span>
                    <span className="text-foreground/50">=</span>
                    <span className="text-emerald-600 dark:text-emerald-400">{'"iris-classifier"'}</span>
                    <span className="text-foreground/50">)</span>
                    {"\n"}
                    <span className="text-cyan-600 dark:text-cyan-400">def</span>
                    <span className="text-foreground/90"> predict</span>
                    <span className="text-foreground/50">(</span>
                    <span className="text-foreground/70">features</span>
                    <span className="text-foreground/50">):</span>
                    {"\n"}
                    <span className="text-foreground/50">{"    "}</span>
                    <span className="text-cyan-600 dark:text-cyan-400">return</span>
                    <span className="text-foreground/90"> model</span>
                    <span className="text-foreground/50">.</span>
                    <span className="text-foreground/90">predict</span>
                    <span className="text-foreground/50">(</span>
                    <span className="text-foreground/70">features</span>
                    <span className="text-foreground/50">)</span>
                  </code>
                </pre>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
