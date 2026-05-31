"use client";

import { motion } from "framer-motion";

const steps = [
  {
    number: "1",
    title: "Connect",
    description: "pip install darpan-sdk and pass your predictions to the API.",
  },
  {
    number: "2",
    title: "Set limits",
    description: "Configure drift thresholds in one click. Choose alert channels: Slack, PagerDuty, or email.",
  },
  {
    number: "3",
    title: "Ship confidently",
    description: "Watch your Reflection Score update in real-time and sleep better knowing your models are monitored.",
  },
];

export function HowItWorks() {
  return (
    <section id="how-it-works" className="py-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <h2 className="text-3xl sm:text-4xl font-bold text-white text-center mb-16 leading-[110%]">
          From signup to insight in 5 minutes
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-8 relative">
          {/* Connecting line (desktop only) */}
          <div className="hidden md:block absolute top-8 left-[calc(16.66%+1.5rem)] right-[calc(16.66%+1.5rem)] h-px bg-emerald-400/30" />

          {steps.map((step, i) => (
            <motion.div
              key={step.number}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.15 }}
              className="text-center relative"
            >
              <div className="w-14 h-14 rounded-full bg-emerald-400/10 border-2 border-emerald-400 text-emerald-400 font-bold text-xl flex items-center justify-center mx-auto mb-4 relative z-10">
                {step.number}
              </div>
              <h3 className="text-xl font-semibold text-white mb-2">
                {step.title}
              </h3>
              <p className="text-zinc-400 text-sm max-w-xs mx-auto">{step.description}</p>
            </motion.div>
          ))}
        </div>

        <p className="text-center text-xs text-zinc-500 tracking-wider">
          5 minutes total &middot; No complex setup &middot; Works with any ML framework
        </p>
      </div>
    </section>
  );
}
