"use client";

import { motion } from "framer-motion";

const integrations = [
  "Prometheus",
  "Grafana",
  "Slack",
  "PagerDuty",
  "AWS",
  "GCP",
  "Azure",
  "MLflow",
  "W&B",
  "Databricks",
  "Hugging Face",
  "Custom API",
];

export function Integrations() {
  return (
    <section className="py-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <h2 className="text-3xl sm:text-4xl font-bold text-white text-center mb-16">
          Works with your stack
        </h2>

        <motion.div
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4 max-w-4xl mx-auto"
        >
          {integrations.map((integration, i) => (
            <motion.div
              key={integration}
              initial={{ opacity: 0, scale: 0.9 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.05 }}
              className="glass rounded-xl p-4 text-center hover:border-emerald-400/30 transition-colors cursor-default"
            >
              <div className="text-sm text-zinc-300 font-medium">
                {integration}
              </div>
            </motion.div>
          ))}
        </motion.div>

        <div className="text-center mt-8">
          <span className="text-zinc-500 text-sm">
            + 20 more integrations →
          </span>
        </div>
      </div>
    </section>
  );
}
