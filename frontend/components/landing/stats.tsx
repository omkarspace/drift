"use client";

import { motion, useInView } from "framer-motion";
import { useRef, useEffect, useState } from "react";
import { TrendingUp, Users, Cpu, Clock } from "lucide-react";

function AnimatedCounter({ end, suffix = "", duration = 2 }: { end: number; suffix?: string; duration?: number }) {
  const [count, setCount] = useState(0);
  const ref = useRef<HTMLSpanElement>(null);
  const isInView = useInView(ref, { once: true, margin: "-100px" });

  useEffect(() => {
    if (!isInView) return;
    let start = 0;
    const step = end / (duration * 60);
    const timer = setInterval(() => {
      start += step;
      if (start >= end) {
        setCount(end);
        clearInterval(timer);
      } else {
        setCount(Math.floor(start));
      }
    }, 1000 / 60);
    return () => clearInterval(timer);
  }, [isInView, end, duration]);

  return (
    <span ref={ref}>
      {count.toLocaleString()}{suffix}
    </span>
  );
}

const stats = [
  {
    label: "Models Monitored",
    value: 12400,
    suffix: "+",
    icon: Cpu,
    color: "from-[var(--gradient-start)] to-[var(--gradient-end)]",
    description: "Across all deployments",
  },
  {
    label: "Distortions Caught",
    value: 890000,
    suffix: "+",
    icon: TrendingUp,
    color: "from-[var(--gradient-mid)] to-[var(--gradient-start)]",
    description: "Before user impact",
  },
  {
    label: "ML Teams",
    value: 340,
    suffix: "+",
    icon: Users,
    color: "from-[var(--gradient-end)] to-[var(--gradient-mid)]",
    description: "Trust Darpan daily",
  },
  {
    label: "Avg Detection Time",
    value: 2.4,
    suffix: "s",
    icon: Clock,
    color: "from-[var(--gradient-start)] to-[var(--gradient-mid)]",
    description: "From distortion to alert",
  },
];

export function Stats() {
  return (
    <section className="relative py-20 lg:py-28 overflow-hidden">
      {/* Background */}
      <div className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-card/30 to-transparent" />
      </div>

      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4 lg:gap-6">
          {stats.map((stat, i) => {
            const Icon = stat.icon;
            return (
              <motion.div
                key={stat.label}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: i * 0.1 }}
                className="group relative overflow-hidden rounded-2xl border border-border/30 bg-card/20 p-5 text-center backdrop-blur-sm transition-all hover:border-border/50 hover:bg-card/40 sm:p-6"
              >
                {/* Glow */}
                <div className={`absolute -top-10 left-1/2 -translate-x-1/2 h-20 w-20 rounded-full bg-gradient-to-br ${stat.color} opacity-0 blur-[40px] group-hover:opacity-20 transition-opacity duration-500`} />
                
                <div className="relative">
                  <div className={`mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br ${stat.color} bg-opacity-10 sm:mb-4 border border-[var(--gradient-start)]/20`}>
                    <Icon className="h-5 w-5 text-foreground" />
                  </div>
                  <div className="text-2xl font-black tracking-tight sm:text-3xl lg:text-4xl text-[var(--gradient-mid)]">
                    <AnimatedCounter 
                      end={stat.value} 
                      suffix={stat.suffix}
                      duration={stat.value > 1000 ? 2.5 : 1.5}
                    />
                  </div>
                  <p className="mt-1 text-xs font-semibold text-foreground/80 sm:text-sm">{stat.label}</p>
                  <p className="mt-0.5 text-[10px] text-muted-foreground/60 sm:text-xs">{stat.description}</p>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
