"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, Eye } from "lucide-react";

export function LandingHero() {
  return (
    <section className="relative min-h-screen flex items-center justify-center overflow-hidden pt-16">
      {/* Gradient Orbs */}
      <div className="gradient-orb w-[600px] h-[600px] bg-emerald-400/8 top-[-200px] right-[-200px]" />
      <div className="gradient-orb w-[400px] h-[400px] bg-white/5 bottom-[-100px] left-[-100px]" />

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
        {/* Logo Strip — social proof above headline */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="flex items-center justify-center gap-6 mb-8 text-xs text-zinc-500 uppercase tracking-widest"
        >
          <span>Trusted by</span>
          <span className="font-semibold text-zinc-300">Stripe</span>
          <span className="w-1 h-1 rounded-full bg-zinc-600" />
          <span className="font-semibold text-zinc-300">Anthropic</span>
          <span className="w-1 h-1 rounded-full bg-zinc-600" />
          <span className="font-semibold text-zinc-300">Weights &amp; Biases</span>
        </motion.div>

        {/* Headline — dream outcome */}
        <motion.h1
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="text-5xl sm:text-6xl lg:text-7xl font-bold text-white tracking-tight max-w-4xl mx-auto leading-[110%]"
        >
          Stop chasing model drift.<br />
          <span className="text-emerald-400">Start predicting it.</span>
        </motion.h1>

        {/* Subheadline — PAS framework */}
        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.1 }}
          className="text-lg sm:text-xl text-zinc-400 max-w-2xl mx-auto mt-6 leading-[120%]"
        >
          Every minute you spend firefighting broken models is a minute your
          competitors are shipping. Darpan catches data anomalies in real-time
          — before they cost you accuracy, revenue, or sleep.
        </motion.p>

        {/* CTAs */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.2 }}
          className="flex flex-col sm:flex-row items-center justify-center gap-4 mt-10"
        >
          <Link
            href="/sign-up"
            className="bg-emerald-400 text-black px-10 py-4 rounded-lg text-base font-semibold hover:bg-emerald-300 transition-colors flex items-center gap-2"
          >
            Start Free Trial
            <ArrowRight className="w-4 h-4" />
          </Link>
          <Link
            href="/sandbox"
            className="border border-white/20 text-white px-10 py-4 rounded-lg text-base font-semibold hover:bg-white/5 transition-colors flex items-center gap-2"
          >
            <Eye className="w-4 h-4" />
            View Demo
          </Link>
        </motion.div>

        {/* FUD Reduction */}
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.6, delay: 0.4 }}
          className="text-xs text-zinc-500 mt-4 tracking-wide"
        >
          Free forever tier &middot; No credit card &middot; 5-minute setup
        </motion.p>

        {/* Dashboard Preview */}
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.5 }}
          className="mt-16 mx-auto max-w-4xl"
        >
          <div className="glass rounded-2xl p-6">
            <div className="grid grid-cols-3 gap-4">
              {[
                { label: "Accuracy", value: "98.2%", status: "healthy" },
                { label: "Drift Score", value: "0.03", status: "healthy" },
                { label: "Latency", value: "45ms", status: "healthy" },
              ].map((metric) => (
                <div
                  key={metric.label}
                  className="bg-white/5 rounded-xl p-4 text-center"
                >
                  <div className="text-2xl font-bold text-white">
                    {metric.value}
                  </div>
                  <div className="text-sm text-zinc-400 mt-1">
                    {metric.label}
                  </div>
                  <div className="w-2 h-2 rounded-full bg-emerald-400 mx-auto mt-2" />
                </div>
              ))}
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
