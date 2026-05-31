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
    problem: "Drift happens silently",
    agitate: "By the time you notice, your users already felt it.",
    solve: "Darpan detects drift in real-time before it hits production.",
  },
  {
    icon: Bell,
    problem: "Your pager screams for every tiny blip",
    agitate: "Your team stops trusting the noise and misses real issues.",
    solve: "Darpan surfaces only the alerts that need human attention.",
  },
  {
    icon: Wrench,
    problem: "Fixing the same drift over and over",
    agitate: "Manual firefighting doesn't scale.",
    solve: "Auto-remediate with one click. Let Darpan handle the routine fixes.",
  },
  {
    icon: Activity,
    problem: "You can't track every model manually",
    agitate: "Some degrade without anyone noticing.",
    solve: "One pane of glass across all your models. Health scores at a glance.",
  },
  {
    icon: FlaskConical,
    problem: "Testing changes in prod is a gamble",
    agitate: "One bad deploy can cost you days of recovery.",
    solve: "Darpan's sandbox lets you test scenarios without touching production.",
  },
  {
    icon: Shield,
    problem: "Compliance audits turn into fire drills",
    agitate: "You scramble to piece together what happened.",
    solve: "Every prediction, drift event, and remediation is auto-logged.",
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
        <h2 className="text-3xl sm:text-4xl font-bold text-white text-center mb-16 leading-[110%]">
          You shouldn&apos;t have to chase every broken model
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
              key={feature.problem}
              variants={item}
              className="glass glass-hover rounded-2xl p-6"
            >
              <feature.icon className="w-8 h-8 text-emerald-400 mb-4" />
              <p className="text-sm text-zinc-400 italic mb-1">{feature.problem}</p>
              <p className="text-zinc-500 text-xs mb-3">{feature.agitate}</p>
              <p className="text-sm text-emerald-400 font-medium">{feature.solve}</p>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  );
}
