"use client";

import { motion } from "framer-motion";

const testimonials = [
  {
    quote:
      "Drift caught a data drift issue that would have degraded our recommendation model by 15%. The Slack alerts saved us hours of debugging.",
    author: "Sarah Chen",
    role: "ML Engineer at Scale AI",
  },
  {
    quote:
      "The @monitor decorator is genius. We added observability to 20 models in an afternoon. Health scores make standup reports trivial.",
    author: "Marcus Johnson",
    role: "Platform Lead at Stripe",
  },
  {
    quote:
      "Finally, a monitoring tool our product team can understand. The plain English health view bridges the gap between ML and business.",
    author: "Emily Rodriguez",
    role: "VP of ML at Notion",
  },
];

export function Testimonials() {
  return (
    <section className="relative overflow-hidden border-y border-border/30 bg-muted/10 py-24 lg:py-32">
      {/* Background gradient */}
      <div className="pointer-events-none absolute inset-0 -z-10">
        <div 
          className="absolute bottom-0 left-1/4 h-[500px] w-[600px] rounded-full opacity-15 blur-[120px] dark:opacity-20"
          style={{ background: 'oklch(0.6 0.18 190)' }}
        />
      </div>
      
      <div className="mx-auto max-w-6xl px-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="mx-auto max-w-xl text-center"
        >
          <h2 className="text-balance text-3xl font-semibold tracking-tight sm:text-4xl">
            Trusted by ML teams
          </h2>
        </motion.div>
        <div className="mt-12 grid gap-4 md:grid-cols-3">
          {testimonials.map((testimonial, index) => (
            <motion.div
              key={testimonial.author}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.4, delay: index * 0.1 }}
              className="rounded-2xl border border-border/40 bg-background/60 p-5 backdrop-blur-sm"
            >
              <p className="text-sm leading-relaxed text-muted-foreground">
                &ldquo;{testimonial.quote}&rdquo;
              </p>
              <div className="mt-4 flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-emerald-500/20 to-cyan-500/20 text-xs font-medium">
                  {testimonial.author.split(' ').map(n => n[0]).join('')}
                </div>
                <div>
                  <p className="text-sm font-medium">{testimonial.author}</p>
                  <p className="text-xs text-muted-foreground">
                    {testimonial.role}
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
