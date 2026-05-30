"use client";

import { motion } from "framer-motion";
import {
  Search,
  Bell,
  Wrench,
  Activity,
  FlaskConical,
  Shield,
} from "lucide-react";

const features = [
  {
    icon: Search,
    title: "Drift Detection",
    description: "Catch data before it breaks your models",
  },
  {
    icon: Bell,
    title: "Real-Time Alerts",
    description: "Get notified instantly when models degrade",
  },
  {
    icon: Wrench,
    title: "Auto-Remediation",
    description: "Fix issues before they impact your users",
  },
  {
    icon: Activity,
    title: "Model Health",
    description: "Track model performance over time",
  },
  {
    icon: FlaskConical,
    title: "What-If Sandbox",
    description: "Test scenarios without risk",
  },
  {
    icon: Shield,
    title: "Governance & Audit",
    description: "Complete audit trail for compliance",
  },
];

const container = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1,
    },
  },
};

const item = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0 },
};

export function Features() {
  return (
    <section id="features" className="py-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <h2 className="text-3xl sm:text-4xl font-bold text-white text-center mb-16">
          Everything you need to monitor ML models
        </h2>

        <motion.div
          variants={container}
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, margin: "-100px" }}
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
        >
          {features.map((feature) => (
            <motion.div
              key={feature.title}
              variants={item}
              className="glass glass-hover rounded-2xl p-6"
            >
              <feature.icon className="w-12 h-12 text-emerald-400 mb-4" />
              <h3 className="text-xl font-semibold text-white mb-2">
                {feature.title}
              </h3>
              <p className="text-zinc-400 text-sm">{feature.description}</p>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  );
}
