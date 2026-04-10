"use client";

import { motion } from "framer-motion";

const companies = [
  "Stripe", "Notion", "OpenAI", "Datadog", "Scale AI", 
  "Hugging Face", "Cohere", "W&B", "Anthropic", "Vercel",
  "Databricks", "MLflow",
];

export function LogoCloud() {
  const doubled = [...companies, ...companies];

  return (
    <section className="relative overflow-hidden py-12 sm:py-14">
      {/* Top and bottom borders */}
      <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-border/40 to-transparent" />
      <div className="absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-border/40 to-transparent" />

      <div className="mx-auto max-w-6xl px-4 sm:px-6 mb-6 sm:mb-8">
        <p className="text-center text-[10px] font-semibold uppercase tracking-[0.25em] text-muted-foreground/40 sm:text-xs">
          Trusted by ML teams at
        </p>
      </div>

      {/* Marquee */}
      <div className="relative flex overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_5%,black_95%,transparent)]">
        <motion.div
          className="flex shrink-0 gap-8 items-center sm:gap-12"
          animate={{ x: [0, "-50%"] }}
          transition={{ duration: 35, repeat: Infinity, ease: "linear" }}
        >
          {doubled.map((company, i) => (
            <div
              key={`${company}-${i}`}
              className="flex shrink-0 items-center gap-2 text-muted-foreground/25 hover:text-muted-foreground/60 transition-colors duration-500 cursor-default"
              title={company}
            >
              {/* Simple letter icon */}
              <div className="flex h-7 w-7 items-center justify-center rounded-lg border border-border/20 bg-card/20 text-[10px] font-bold sm:h-8 sm:w-8 sm:text-xs">
                {company.charAt(0)}
              </div>
              <span className="text-sm font-semibold tracking-tight whitespace-nowrap sm:text-base">
                {company}
              </span>
            </div>
          ))}
        </motion.div>
      </div>
    </section>
  );
}
