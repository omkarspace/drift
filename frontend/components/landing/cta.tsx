"use client";

import { Button } from "@/components/ui/button";
import { ArrowRight, Github } from "lucide-react";
import { motion } from "framer-motion";

export function CTA() {
  return (
    <section className="py-24 lg:py-32">
      <div className="mx-auto max-w-6xl px-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="relative overflow-hidden rounded-3xl border border-border/40 bg-card/40 p-10 backdrop-blur-sm lg:p-16"
        >
          {/* Gaussian blur gradient backgrounds */}
          <div className="pointer-events-none absolute inset-0 -z-10">
            <div 
              className="absolute -top-20 -right-20 h-[350px] w-[350px] animate-pulse-glow rounded-full opacity-25 blur-[100px] dark:opacity-35"
              style={{ background: 'oklch(0.65 0.2 170)' }}
            />
            <div 
              className="absolute -bottom-20 -left-20 h-[300px] w-[300px] animate-float rounded-full opacity-20 blur-[90px] dark:opacity-30"
              style={{ background: 'oklch(0.6 0.18 210)' }}
            />
          </div>
          
          <div className="relative mx-auto max-w-2xl text-center">
            <h2 className="text-balance text-3xl font-semibold tracking-tight sm:text-4xl">
              Stop flying blind on your ML models
            </h2>
            <p className="mt-4 text-pretty text-muted-foreground">
              Get started with Drift in minutes. Deploy with Docker Compose or try
              the demo mode with a pre-loaded Iris classifier.
            </p>
            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Button size="lg" className="group h-12 rounded-full bg-gradient-to-r from-emerald-500 to-cyan-500 px-7 text-white hover:opacity-90">
                Start Monitoring
                <ArrowRight className="ml-2 h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </Button>
              <Button size="lg" variant="outline" className="h-12 rounded-full border-border/60 px-6">
                <Github className="mr-2 h-4 w-4" />
                Star on GitHub
              </Button>
            </div>
            <p className="mt-6 text-xs text-muted-foreground">
              Open source under MIT License. No credit card required.
            </p>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
