"use client";

import { motion } from "framer-motion";

const stats = [
  { value: "10,000+", label: "Models Monitored", subtext: "Across 200+ organizations" },
  { value: "2.5M", label: "Predictions / Day", subtext: "Analyzed in real-time" },
  { value: "99.9%", label: "Uptime SLA", subtext: "Guaranteed across all tiers" },
];

export function Stats() {
  return (
    <section className="py-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-4xl mx-auto">
          {stats.map((stat, i) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1 }}
              className="text-center"
            >
              <div className="text-5xl font-bold text-emerald-400 mb-1">
                {stat.value}
              </div>
              <div className="text-sm text-zinc-400 mb-1">{stat.label}</div>
              <div className="text-xs text-zinc-600">{stat.subtext}</div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
