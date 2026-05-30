"use client";

const logos = [
  "Stripe",
  "OpenAI",
  "Anthropic",
  "Vercel",
  "LangChain",
  "Databricks",
  "Weights & Biases",
  "Cohere",
];

export function LogoCloud() {
  return (
    <section className="py-16 border-t border-b border-white/5">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <p className="text-center text-xs uppercase tracking-widest text-zinc-500 mb-8">
          Trusted by teams building the future of AI
        </p>

        {/* Marquee Container */}
        <div className="overflow-hidden relative">
          <div className="animate-marquee flex items-center gap-16 whitespace-nowrap">
            {/* Double the logos for seamless loop */}
            {[...logos, ...logos].map((logo, i) => (
              <div
                key={`${logo}-${i}`}
                className="text-zinc-500 hover:text-zinc-300 transition-colors text-lg font-semibold opacity-40 hover:opacity-70"
              >
                {logo}
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
