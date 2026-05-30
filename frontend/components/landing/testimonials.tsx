"use client";

import { motion } from "framer-motion";
import { Star } from "lucide-react";

const testimonials = [
  {
    quote:
      "Darpan caught a drift that our old tool missed. Saved us from a major incident.",
    author: "Sarah Chen",
    company: "Stripe",
    initials: "SC",
  },
  {
    quote:
      "We caught drift 3 weeks before it hit prod. Saved us $2M in potential losses.",
    author: "James Park",
    company: "Anthropic",
    initials: "JP",
  },
  {
    quote:
      "The best ML observability tool I've used. Clean, fast, and reliable.",
    author: "Priya Singh",
    company: "Weights & Biases",
    initials: "PS",
  },
];

export function Testimonials() {
  return (
    <section className="py-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <h2 className="text-3xl sm:text-4xl font-bold text-white text-center mb-16">
          Loved by ML teams worldwide
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {testimonials.map((testimonial, i) => (
            <motion.div
              key={testimonial.author}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1 }}
              className="glass rounded-2xl p-6 border-l-2 border-l-emerald-400"
            >
              {/* Stars */}
              <div className="flex gap-1 mb-4">
                {[...Array(5)].map((_, j) => (
                  <Star
                    key={j}
                    className="w-4 h-4 fill-emerald-400 text-emerald-400"
                  />
                ))}
              </div>

              {/* Quote */}
              <p className="text-zinc-300 italic mb-6">
                &ldquo;{testimonial.quote}&rdquo;
              </p>

              {/* Author */}
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-emerald-400/20 flex items-center justify-center text-emerald-400 text-sm font-semibold">
                  {testimonial.initials}
                </div>
                <div>
                  <div className="text-white text-sm font-medium">
                    {testimonial.author}
                  </div>
                  <div className="text-zinc-500 text-xs">
                    {testimonial.company}
                  </div>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
