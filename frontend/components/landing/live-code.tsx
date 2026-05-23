"use client";

import { motion } from "framer-motion";
import { Copy, Check } from "lucide-react";
import { useState } from "react";

const codeBlocks = [
  {
    title: "Install",
    language: "bash",
    code: `pip install darpan-sdk`,
  },
  {
    title: "Monitor",
    language: "python",
    code: `from darpan_sdk import DarpanClient

client = DarpanClient(api_key="dk_live_***")

@client.monitor("fraud-detector", version="v2.1")
def predict(transaction):
    features = extract_features(transaction)
    score = model.predict_proba(features)
    return {"fraud_score": score, "action": "block" if score > 0.85 else "allow"}`,
  },
  {
    title: "Query",
    language: "python",
    code: `# Get real-time drift metrics
metrics = client.get_drift_report("fraud-detector")
print(f"PSI Score: {metrics.psi}")          # 0.042
print(f"Features Drifted: {metrics.count}") # 2/15
print(f"Health Score: {metrics.health}")     # 94/100`,
  },
];

function CodeBlock({ block, index }: { block: typeof codeBlocks[0]; index: number }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(block.code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.5, delay: index * 0.15 }}
    >
      <div className="relative overflow-hidden rounded-xl border border-border/30 bg-[oklch(0.06_0.01_280)]">
        {/* Top gradient line */}
        <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-indigo-500/40 to-transparent" />
        
        {/* Header */}
        <div className="flex items-center justify-between border-b border-border px-4 py-2">
          <div className="flex items-center gap-2">
            <div className="h-2 w-2 rounded-full bg-primary/60" />
            <span className="text-[10px] font-mono text-muted-foreground/50 uppercase tracking-wider">{block.title}</span>
          </div>
          <button
            onClick={handleCopy}
            className="flex items-center gap-1 rounded-md px-2 py-1 text-[10px] text-muted-foreground/40 transition-colors hover:text-muted-foreground hover:bg-muted/50"
          >
            {copied ? <Check className="h-3 w-3 text-foreground" /> : <Copy className="h-3 w-3" />}
            {copied ? "Copied!" : "Copy"}
          </button>
        </div>
        
        {/* Code */}
        <pre className="overflow-x-auto p-4 text-xs sm:text-sm leading-relaxed">
          <code className="font-mono">
            {block.code.split("\n").map((line, i) => (
              <div key={i} className="flex">
                <span className="mr-4 select-none text-muted-foreground/20 w-4 text-right shrink-0 hidden sm:inline">{i + 1}</span>
                <span className={
                  line.startsWith("#") ? "text-muted-foreground/50 italic" :
                  line.startsWith("from") || line.startsWith("import") ? "text-violet-300" :
                  line.startsWith("@") ? "text-muted-foreground" :
                  line.startsWith("def ") ? "text-blue-300" :
                  line.startsWith("pip") ? "text-foreground" :
                  line.includes("print") ? "text-muted-foreground" :
                  line.includes("=") ? "text-foreground/80" :
                  "text-foreground/70"
                }>{line || "\u00A0"}</span>
              </div>
            ))}
          </code>
        </pre>
      </div>
    </motion.div>
  );
}

export function LiveCode() {
  return (
    <section id="sdk" className="relative py-24 lg:py-32 overflow-hidden">
      {/* Background */}
      <div className="pointer-events-none absolute inset-0 -z-10">
        <div
          className="absolute bottom-0 left-1/4 h-[600px] w-[600px] rounded-full opacity-10 blur-[140px] dark:opacity-15"
          style={{ background: "oklch(0.55 0.22 265)" }}
        />
      </div>

      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="grid gap-10 lg:grid-cols-2 lg:gap-16 items-center">
          {/* Left: Content */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
          >
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground/60 mb-4">
              Developer Experience
            </p>
            <h2 className="text-3xl font-bold tracking-tight sm:text-4xl lg:text-5xl">
              Three lines to{" "}
              <span className="text-foreground">full observability</span>
            </h2>
            <p className="mt-4 text-muted-foreground sm:text-lg text-pretty">
              The Darpan SDK wraps any model with a single decorator. 
              Zero boilerplate, zero latency overhead, zero excuses for flying blind.
            </p>
            
            <div className="mt-8 space-y-4">
              {[
                { step: "01", text: "Install the SDK with pip" },
                { step: "02", text: "Decorate your predict function" },
                { step: "03", text: "Ship it — monitoring is automatic" },
              ].map((item, i) => (
                <motion.div
                  key={item.step}
                  initial={{ opacity: 0, x: -10 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: 0.2 + i * 0.1 }}
                  className="flex items-center gap-4"
                >
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-primary/20 to-violet-500/20 text-xs font-bold text-foreground">
                    {item.step}
                  </span>
                  <span className="text-sm text-muted-foreground">{item.text}</span>
                </motion.div>
              ))}
            </div>
          </motion.div>

          {/* Right: Code blocks */}
          <div className="space-y-3">
            {codeBlocks.map((block, i) => (
              <CodeBlock key={block.title} block={block} index={i} />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
