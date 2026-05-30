"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";

const models = [
  { name: "Model A", status: "healthy", color: "bg-emerald-400" },
  { name: "Model B", status: "drift", color: "bg-yellow-400" },
  { name: "Model C", status: "alert", color: "bg-red-400" },
];

export function LiveDemo() {
  return (
    <section className="py-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <h2 className="text-3xl sm:text-4xl font-bold text-white text-center mb-16">
          See Darpan in action
        </h2>

        <motion.div
          initial={{ opacity: 0, y: 40 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="max-w-4xl mx-auto"
        >
          {/* Browser Chrome */}
          <div className="glass rounded-2xl overflow-hidden">
            {/* Title Bar */}
            <div className="flex items-center gap-2 px-4 py-3 border-b border-white/10">
              <div className="w-3 h-3 rounded-full bg-red-500" />
              <div className="w-3 h-3 rounded-full bg-yellow-500" />
              <div className="w-3 h-3 rounded-full bg-green-500" />
              <div className="flex-1 text-center text-xs text-zinc-500">
                Darpan Dashboard
              </div>
            </div>

            {/* Dashboard Content */}
            <div className="p-6">
              <div className="grid grid-cols-3 gap-4 mb-6">
                {models.map((model) => (
                  <div key={model.name} className="bg-white/5 rounded-xl p-4">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-white text-sm font-medium">
                        {model.name}
                      </span>
                      <div className={`w-2 h-2 rounded-full ${model.color}`} />
                    </div>
                    <div className="text-xs text-zinc-400 capitalize">
                      {model.status}
                    </div>
                  </div>
                ))}
              </div>

              {/* Mini Chart */}
              <div className="bg-white/5 rounded-xl p-4">
                <div className="text-xs text-zinc-400 mb-3">
                  Drift Score Timeline
                </div>
                <div className="h-24 flex items-end gap-1">
                  {[40, 55, 45, 60, 50, 65, 55, 70, 60, 75, 65, 80].map(
                    (h, i) => (
                      <div
                        key={i}
                        className="flex-1 bg-emerald-400/30 rounded-t"
                        style={{ height: `${h}%` }}
                      />
                    )
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* CTA */}
          <div className="text-center mt-8">
            <Link
              href="/sandbox"
              className="inline-flex items-center gap-2 text-emerald-400 hover:text-emerald-300 font-semibold transition-colors"
            >
              Try Live Demo
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
