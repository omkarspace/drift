"use client";

import { motion } from "framer-motion";
import { Star } from "lucide-react";

const testimonials = [
  {
    quote: "Darpan caught a drift pattern our legacy tool missed for 6 weeks — in the first hour.",
    author: "Sarah Chen",
    role: "ML Engineer",
    company: "Stripe",
    initials: "SC",
    source: "Verified",
  },
  {
    quote: "We caught drift 3 weeks before it hit prod. Saved us an estimated $2M in potential losses.",
    author: "James Park",
    role: "Head of AI",
    company: "Anthropic",
    initials: "JP",
    source: "Verified",
  },
  {
    quote: "The best ML observability tool I have used. Clean, fast, and dead reliable.",
    author: "Priya Singh",
    role: "ML Platform Lead",
    company: "Weights & Biases",
    initials: "PS",
    source: "G2 Review",
  },
];

export function Testimonials() {
  return (
    <section className="py-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <h2 className="text-3xl sm:text-4xl font-bold text-white text-center mb-16 leading-[110%]">
          Loved by ML teams shipping at scale
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {testimonials.map((t, i) => (
            <motion.div
              key={t.author}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1 }}
              className="glass rounded-2xl p-6 border-l-2 border-l-emerald-400 flex flex-col"
            >
              {/* Stars */}
              <div className="flex gap-1 mb-4">
                {[...Array(5)].map((_, j) => (
                  <Star key={j} className="w-4 h-4 fill-emerald-400 text-emerald-400" />
                ))}
              </div>

              {/* Quote */}
              <p className="text-zinc-300 italic mb-6 flex-1 leading-relaxed">
                &ldquo;{t.quote}&rdquo;
              </p>

              {/* Author */}
              <div className="flex items-center gap-3 mb-3">
                <div className="w-10 h-10 rounded-full bg-emerald-400/20 flex items-center justify-center text-emerald-400 text-sm font-semibold">
                  {t.initials}
                </div>
                <div>
                  <div className="text-white text-sm font-medium">{t.author}</div>
                  <div className="text-zinc-500 text-xs">
                    {t.role}, {t.company}
                  </div>
                </div>
              </div>

              {/* Source Badge */}
              <div className="text-[10px] text-emerald-400/60 font-medium uppercase tracking-wider">
                &mdash; {t.source}
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
