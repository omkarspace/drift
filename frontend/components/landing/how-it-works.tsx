"use client";

import { motion } from "framer-motion";

const steps = [
  {
    number: "1",
    title: "Connect Your Models",
    description: "pip install darpan-sdk and pass your predictions",
  },
  {
    number: "2",
    title: "Configure Thresholds",
    description: "Set mirror limits for drift scores and alert channels",
  },
  {
    number: "3",
    title: "Monitor & Alert",
    description: "Watch your models in real-time",
  },
];

export function HowItWorks() {
  return (
    <section id="how-it-works" className="py-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <h2 className="text-3xl sm:text-4xl font-bold text-white text-center mb-16">
          Get started in 3 steps
        </h2>

        {/* Steps */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-12">
          {steps.map((step, i) => (
            <motion.div
              key={step.number}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.15 }}
              className="text-center"
            >
              <div className="w-12 h-12 rounded-full bg-emerald-400 text-black font-bold text-xl flex items-center justify-center mx-auto mb-4">
                {step.number}
              </div>
              <h3 className="text-xl font-semibold text-white mb-2">
                {step.title}
              </h3>
              <p className="text-zinc-400 text-sm">{step.description}</p>
            </motion.div>
          ))}
        </div>

        {/* Code Terminal */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="glass rounded-2xl p-6 max-w-2xl mx-auto"
        >
          <div className="flex items-center gap-2 mb-4">
            <div className="w-3 h-3 rounded-full bg-red-500" />
            <div className="w-3 h-3 rounded-full bg-yellow-500" />
            <div className="w-3 h-3 rounded-full bg-green-500" />
          </div>
          <pre className="font-mono text-sm text-zinc-300 overflow-x-auto">
            <code>{`$ pip install darpan-sdk
$ darpan connect --model my-model
$ darpan monitor --alert slack`}</code>
          </pre>
        </motion.div>
      </div>
    </section>
  );
}
