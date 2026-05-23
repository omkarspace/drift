"use client";

import { motion } from "framer-motion";
import { Star, Quote } from "lucide-react";

const testimonials = [
  {
    quote: "Darpan caught a data drift issue that would have degraded our recommendation model by 15%. The Slack alerts saved us hours of debugging.",
    author: "Sarah Chen",
    role: "ML Engineer",
    company: "Scale AI",
    gradient: "from-primary to-primary",
    featured: true,
  },
  {
    quote: "The @monitor decorator is genius. We added observability to 20 models in an afternoon. Health scores make standup reports trivial.",
    author: "Marcus Johnson",
    role: "Platform Lead",
    company: "Stripe",
    gradient: "from-primary to-violet-500",
    featured: false,
  },
  {
    quote: "Finally, a monitoring tool our product team can understand. The plain English health view bridges the gap between ML and business.",
    author: "Emily Rodriguez",
    role: "VP of ML",
    company: "Notion",
    gradient: "from-rose-500 to-pink-500",
    featured: false,
  },
  {
    quote: "Integrated with our existing Prometheus stack in under an hour. The 14 pre-built alert rules are production-grade out of the box.",
    author: "James Park",
    role: "Senior MLOps",
    company: "Cohere",
    gradient: "from-amber-500 to-orange-500",
    featured: false,
  },
  {
    quote: "LLM cost tracking alone is worth it. We cut our OpenAI bill by 30% after we could actually see where tokens were going.",
    author: "Priya Nair",
    role: "AI Infrastructure",
    company: "Hugging Face",
    gradient: "from-primary to-primary",
    featured: false,
  },
  {
    quote: "The drift SDK wraps any sklearn or PyTorch model with zero boilerplate. We had full monitoring coverage in days, not weeks.",
    author: "Liam Walsh",
    role: "Head of MLOps",
    company: "Weights & Biases",
    gradient: "from-primary to-primary",
    featured: false,
  },
];

export function Testimonials() {
  return (
    <section className="relative overflow-hidden py-24 lg:py-32">
      {/* Background */}
      <div className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-card/20 to-transparent" />
        <div
          className="absolute bottom-0 left-1/4 h-[500px] w-[700px] rounded-full opacity-8 blur-[130px] dark:opacity-12"
          style={{ background: "oklch(0.6 0.18 190)" }}
        />
      </div>

      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="mx-auto max-w-2xl text-center mb-14 sm:mb-16"
        >
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground/60 mb-4">
            Loved by Engineers
          </p>
          <h2 className="text-balance text-3xl font-bold tracking-tight sm:text-4xl lg:text-5xl">
            Trusted by ML teams at the{" "}
            <span className="text-foreground">world&apos;s best</span> companies
          </h2>
        </motion.div>

        {/* Grid */}
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {testimonials.map((t, index) => (
            <motion.div
              key={t.author}
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-40px" }}
              transition={{ duration: 0.5, delay: index * 0.08 }}
              className={`group relative overflow-hidden rounded-2xl border border-border/30 bg-card/20 p-6 backdrop-blur-sm transition-all duration-500 hover:border-border/50 hover:bg-card/40 hover:-translate-y-1 ${
                t.featured ? "sm:col-span-2 lg:col-span-1 lg:row-span-1" : ""
              }`}
            >
              {/* Top accent */}
              <div className={`absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/10 to-transparent group-hover:via-white/20 transition-all duration-500`} />

              {/* Quote icon */}
              <Quote className="h-5 w-5 text-muted-foreground/15 mb-3" />

              {/* Stars */}
              <div className="flex gap-0.5 mb-3">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star key={i} className="h-3.5 w-3.5 fill-foreground text-muted-foreground/80" />
                ))}
              </div>

              {/* Quote */}
              <p className="text-sm leading-relaxed text-muted-foreground mb-6">
                &ldquo;{t.quote}&rdquo;
              </p>

              {/* Author */}
              <div className="flex items-center gap-3 mt-auto">
                <div
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br ${t.gradient} text-xs font-bold text-primary-foreground shadow-md`}
                >
                  {t.author.split(" ").map((n) => n[0]).join("")}
                </div>
                <div>
                  <p className="text-sm font-semibold">{t.author}</p>
                  <p className="text-xs text-muted-foreground">
                    {t.role} · <span className="text-foreground/50">{t.company}</span>
                  </p>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
