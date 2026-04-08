"use client";

import { motion } from "framer-motion";

const companies = [
  {
    name: "Stripe",
    logo: (
      <svg viewBox="0 0 60 25" fill="currentColor" aria-label="Stripe" className="h-5 w-auto">
        <path d="M59.64 14.28h-8.06v-2.27c0-.9.74-1.24 1.54-1.24 1.27 0 2.54.5 3.53 1.08l1.3-2.45c-1.24-.76-2.98-1.28-4.83-1.28-2.96 0-4.97 1.53-4.97 4.09v1.58h-2.33v2.96h2.33v8.21h3.43v-8.21h5.1l.96-2.47V10.5l1 3.78zm-15.84-.74h-3.43v2.47l-.05-.05c-.8-1.87-2.68-2.97-5.03-2.97-3.95 0-6.98 3.15-6.98 7.33 0 4.12 2.9 7.28 6.98 7.28 2.35 0 4.16-1.06 5.03-2.87l.05-.05v2.42h3.43v-13.56zm-7.65 11.1c-2.32 0-4.08-1.77-4.08-4.24 0-2.46 1.76-4.27 4.08-4.27 2.3 0 4.1 1.81 4.1 4.27 0 2.47-1.8 4.24-4.1 4.24zm-15.3-11.1H17.4v2.47l-.04-.05c-.82-1.87-2.7-2.97-5.04-2.97-3.96 0-6.98 3.15-6.98 7.33 0 4.12 2.88 7.28 6.98 7.28 2.35 0 4.17-1.06 5.04-2.87l.04-.05v2.42h3.44v-13.56zm-7.65 11.1c-2.32 0-4.08-1.77-4.08-4.24 0-2.46 1.76-4.27 4.08-4.27 2.3 0 4.1 1.81 4.1 4.27 0 2.47-1.8 4.24-4.1 4.24z" />
      </svg>
    ),
  },
  {
    name: "Notion",
    logo: (
      <svg viewBox="0 0 100 100" fill="currentColor" aria-label="Notion" className="h-5 w-auto">
        <path d="M6 6.7C9 9.2 10 8.9 15.3 8.6l72-4.3C88.6 4 90 5.5 90 7v77.3c0 2.3-.3 4.3-4 7.5l-10.7 7.7c-2 1.4-3 1.7-6.6 1.7H8.5c-3.4 0-6-2.3-6-5.3V13c0-2.7 1.3-5 3.5-6.3zM30.5 27.5c.3 2.6.4 5.5 0 8l-.5 35.5c0 3.3 2 4.5 4.8 4.5h6.7c2.5 0 4.5-1 4.5-4.5V27.5c0-3.1-1.7-4.5-4.5-4.5H35c-2.8 0-4.8 1.4-4.5 4.5z" />
      </svg>
    ),
  },
  {
    name: "OpenAI",
    logo: (
      <svg viewBox="0 0 100 100" fill="currentColor" aria-label="OpenAI" className="h-5 w-auto">
        <path d="M50 0C22.4 0 0 22.4 0 50s22.4 50 50 50 50-22.4 50-50S77.6 0 50 0zm23.4 72.5c-3.2 3.2-7.1 5-11.2 5.6l-1.3-4.4c6.2-1.5 11.2-6.5 12.7-12.7l4.4 1.3c-.6 4.1-2.4 8-4.6 10.2zm-23.4 0c-12.4 0-22.5-10.1-22.5-22.5S37.6 27.5 50 27.5 72.5 37.6 72.5 50 62.4 72.5 50 72.5z" />
      </svg>
    ),
  },
  {
    name: "Datadog",
    logo: (
      <svg viewBox="0 0 200 200" fill="currentColor" aria-label="Datadog" className="h-5 w-auto">
        <path d="M100 0C44.8 0 0 44.8 0 100s44.8 100 100 100 100-44.8 100-100S155.2 0 100 0zm0 180c-44.2 0-80-35.8-80-80s35.8-80 80-80 80 35.8 80 80-35.8 80-80 80z" />
      </svg>
    ),
  },
  {
    name: "Scale AI",
    logo: (
      <svg viewBox="0 0 80 30" fill="currentColor" aria-label="Scale AI" className="h-4 w-auto">
        <text x="0" y="24" fontSize="26" fontFamily="sans-serif" fontWeight="700">Scale</text>
      </svg>
    ),
  },
  {
    name: "Hugging Face",
    logo: (
      <svg viewBox="0 0 95 88" fill="currentColor" aria-label="HuggingFace" className="h-6 w-auto">
        <path d="M47.5 0C21.3 0 0 19.7 0 44c0 24.3 21.3 44 47.5 44S95 68.3 95 44C95 19.7 73.7 0 47.5 0zm-12 51.5c-3 0-5.5-2.5-5.5-5.5s2.5-5.5 5.5-5.5 5.5 2.5 5.5 5.5-2.5 5.5-5.5 5.5zm24 0c-3 0-5.5-2.5-5.5-5.5s2.5-5.5 5.5-5.5 5.5 2.5 5.5 5.5-2.5 5.5-5.5 5.5z" />
      </svg>
    ),
  },
  {
    name: "Cohere",
    logo: (
      <svg viewBox="0 0 80 30" fill="currentColor" aria-label="Cohere" className="h-4 w-auto">
        <text x="0" y="24" fontSize="24" fontFamily="sans-serif" fontWeight="600">Cohere</text>
      </svg>
    ),
  },
  {
    name: "Weights & Biases",
    logo: (
      <svg viewBox="0 0 50 30" fill="currentColor" aria-label="W&B" className="h-5 w-auto">
        <text x="0" y="24" fontSize="22" fontFamily="sans-serif" fontWeight="800">W&B</text>
      </svg>
    ),
  },
];

export function LogoCloud() {
  const doubled = [...companies, ...companies];

  return (
    <section className="relative overflow-hidden border-y border-border/30 py-14">
      <div className="mx-auto max-w-6xl px-6 mb-8">
        <p className="text-center text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground/60">
          Trusted by ML teams at
        </p>
      </div>

      {/* Marquee container */}
      <div className="relative flex overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_10%,black_90%,transparent)]">
        <motion.div
          className="flex shrink-0 gap-12 items-center"
          animate={{ x: [0, "-50%"] }}
          transition={{ duration: 30, repeat: Infinity, ease: "linear" }}
        >
          {doubled.map((company, i) => (
            <div
              key={`${company.name}-${i}`}
              className="flex shrink-0 items-center gap-2 text-muted-foreground/40 hover:text-muted-foreground/80 transition-colors duration-300"
              title={company.name}
            >
              {company.logo}
              <span className="text-sm font-semibold tracking-tight hidden sm:block">
                {company.name}
              </span>
            </div>
          ))}
        </motion.div>
      </div>
    </section>
  );
}
