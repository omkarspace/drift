"use client";

import { motion } from "framer-motion";

const logos = [
  { name: "Stripe", quote: "Caught drift our old tool missed.", author: "Sarah C." },
  { name: "Anthropic", quote: "Saved us 3 weeks of prod incidents.", author: "James P." },
  { name: "Vercel", quote: "Setup in 5 minutes. Works perfectly.", author: "Lee R." },
  { name: "LangChain", quote: "Integrates seamlessly with our stack.", author: "Harrison M." },
  { name: "Databricks", quote: "Monitors 200+ models effortlessly.", author: "Matei Z." },
  { name: "Cohere", quote: "Essential for LLM observability.", author: "Aidan G." },
];

export function LogoCloud() {
  return (
    <section className="py-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <p className="text-center text-xs uppercase tracking-widest text-zinc-500 mb-10">
          Trusted by teams shipping ML at scale
        </p>

        <div className="grid grid-cols-2 md:grid-cols-3 gap-4 max-w-4xl mx-auto">
          {logos.map((logo, i) => (
            <motion.div
              key={logo.name}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.05 }}
              className="glass rounded-xl p-4 text-center"
            >
              <p className="text-zinc-300 font-semibold text-sm mb-1">{logo.name}</p>
              <p className="text-zinc-500 text-xs italic leading-relaxed">
                &ldquo;{logo.quote}&rdquo;
              </p>
              <p className="text-zinc-600 text-[10px] mt-2">&mdash; {logo.author}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
