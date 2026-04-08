"use client";

import { motion } from "framer-motion";
import { Star } from "lucide-react";

const testimonials = [
  {
    quote:
      "Drift caught a data drift issue that would have degraded our recommendation model by 15%. The Slack alerts saved us hours of debugging.",
    author: "Sarah Chen",
    role: "ML Engineer",
    company: "Scale AI",
    avatarColors: ["oklch(0.65 0.2 160)", "oklch(0.55 0.18 200)"],
    stars: 5,
  },
  {
    quote:
      "The @monitor decorator is genius. We added observability to 20 models in an afternoon. Health scores make standup reports trivial.",
    author: "Marcus Johnson",
    role: "Platform Lead",
    company: "Stripe",
    avatarColors: ["oklch(0.6 0.22 260)", "oklch(0.5 0.2 280)"],
    stars: 5,
  },
  {
    quote:
      "Finally, a monitoring tool our product team can understand. The plain English health view bridges the gap between ML and business.",
    author: "Emily Rodriguez",
    role: "VP of ML",
    company: "Notion",
    avatarColors: ["oklch(0.65 0.2 30)", "oklch(0.6 0.22 10)"],
    stars: 5,
  },
  {
    quote:
      "Integrated with our existing Prometheus stack in under an hour. The 14 pre-built alert rules are production-grade out of the box.",
    author: "James Park",
    role: "Senior MLOps",
    company: "Cohere",
    avatarColors: ["oklch(0.7 0.18 80)", "oklch(0.6 0.2 60)"],
    stars: 5,
  },
  {
    quote:
      "LLM cost tracking alone is worth it. We cut our OpenAI bill by 30% after we could actually see where tokens were going.",
    author: "Priya Nair",
    role: "AI Infrastructure",
    company: "Hugging Face",
    avatarColors: ["oklch(0.65 0.2 300)", "oklch(0.55 0.22 280)"],
    stars: 5,
  },
  {
    quote:
      "The drift SDK wraps any sklearn or PyTorch model with zero boilerplate. We had full monitoring coverage in days, not weeks.",
    author: "Liam Walsh",
    role: "Head of MLOps",
    company: "Weights & Biases",
    avatarColors: ["oklch(0.6 0.2 170)", "oklch(0.5 0.18 190)"],
    stars: 5,
  },
];

function AvatarGradient({
  name,
  colors,
}: {
  name: string;
  colors: [string, string];
}) {
  const initials = name
    .split(" ")
    .map((n) => n[0])
    .join("");
  return (
    <div
      className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white shadow-md"
      style={{
        background: `linear-gradient(135deg, ${colors[0]}, ${colors[1]})`,
      }}
    >
      <span className="relative z-10">{initials}</span>
    </div>
  );
}

export function Testimonials() {
  return (
    <section className="relative overflow-hidden border-y border-border/30 bg-muted/10 py-24 lg:py-32">
      {/* Background gradients */}
      <div className="pointer-events-none absolute inset-0 -z-10">
        <div
          className="absolute bottom-0 left-1/4 h-[500px] w-[700px] rounded-full opacity-10 blur-[130px] dark:opacity-15"
          style={{ background: "oklch(0.6 0.18 190)" }}
        />
        <div
          className="absolute top-0 right-1/4 h-[400px] w-[500px] rounded-full opacity-8 blur-[120px] dark:opacity-12"
          style={{ background: "oklch(0.65 0.2 270)" }}
        />
      </div>

      <div className="mx-auto max-w-6xl px-6">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="mx-auto max-w-2xl text-center mb-16"
        >
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground/60 mb-4">
            Social Proof
          </p>
          <h2 className="text-balance text-3xl font-bold tracking-tight sm:text-4xl">
            Trusted by ML teams at the world&apos;s best companies
          </h2>
          <p className="mt-4 text-muted-foreground text-balance">
            Join hundreds of engineers who've added real-time observability to their ML pipelines.
          </p>
        </motion.div>

        {/* Grid */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {testimonials.map((t, index) => (
            <motion.div
              key={t.author}
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-40px" }}
              transition={{ duration: 0.5, delay: index * 0.08 }}
              className="group relative overflow-hidden rounded-2xl border border-border/40 bg-background/60 p-6 backdrop-blur-sm transition-all duration-300 hover:border-border/70 hover:shadow-lg hover:-translate-y-0.5"
            >
              {/* Top gradient accent on hover */}
              <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-emerald-500/0 to-transparent group-hover:via-emerald-500/50 transition-all duration-500" />

              {/* Stars */}
              <div className="flex gap-1 mb-4">
                {Array.from({ length: t.stars }).map((_, i) => (
                  <Star key={i} className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                ))}
              </div>

              {/* Quote */}
              <p className="text-sm leading-relaxed text-muted-foreground mb-6 flex-1">
                &ldquo;{t.quote}&rdquo;
              </p>

              {/* Author */}
              <div className="flex items-center gap-3">
                <AvatarGradient
                  name={t.author}
                  colors={t.avatarColors as [string, string]}
                />
                <div>
                  <p className="text-sm font-semibold">{t.author}</p>
                  <p className="text-xs text-muted-foreground">
                    {t.role} · <span className="text-foreground/60">{t.company}</span>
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
