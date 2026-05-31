"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";

export function FinalCTA() {
  return (
    <section className="py-24 relative overflow-hidden">
      {/* Gradient Orbs */}
      <div className="gradient-orb w-[500px] h-[500px] bg-emerald-400/10 top-[-200px] left-1/2 -translate-x-1/2" />
      <div className="gradient-orb w-[300px] h-[300px] bg-white/5 bottom-[-100px] right-[-100px]" />

      <div className="relative z-10 max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
        <motion.h2
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-3xl sm:text-4xl font-bold text-white mb-6 leading-[110%]"
        >
          Don&apos;t let drift catch you off guard
        </motion.h2>

        <motion.p
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ delay: 0.1 }}
          className="text-zinc-400 text-lg mb-6 max-w-xl mx-auto leading-[120%]"
        >
          You&apos;ve seen what proactive monitoring looks like. The only
          question left is: how much longer can you afford to fly blind?
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ delay: 0.2 }}
        >
          <Link
            href="/sign-up"
            className="inline-flex items-center gap-2 bg-emerald-400 text-black px-10 py-4 rounded-lg text-base font-semibold hover:bg-emerald-300 transition-colors"
          >
            Start Free Trial
            <ArrowRight className="w-5 h-5" />
          </Link>
        </motion.div>

        <motion.p
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          transition={{ delay: 0.3 }}
          className="text-xs text-zinc-500 mt-4 tracking-wide"
        >
          No credit card &middot; Free forever tier &middot; 5-minute setup
        </motion.p>
      </div>
    </section>
  );
}
