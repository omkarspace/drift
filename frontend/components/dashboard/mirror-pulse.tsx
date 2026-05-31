"use client";

import { motion } from "framer-motion";
import { useReflectionScore } from "@/hooks/use-reflection-score";
import { MirrorRing } from "@/components/dashboard/MirrorRing";
import { Sparkles } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";

export function MirrorPulse() {
  const { data, isLoading, error } = useReflectionScore();
  const [aiOpen, setAiOpen] = useState(false);

  const score = data?.score ?? 0;
  const status = data?.status ?? "loading";
  const message = data?.message ?? "Loading your model data...";

  const statusColor =
    status === "healthy"
      ? "text-emerald-400"
      : status === "warning"
      ? "text-amber-400"
      : "text-rose-400";

  return (
    <section className="mb-8">
      <div className="glass rounded-2xl p-6 relative overflow-hidden">
        <div className="gradient-orb w-64 h-64 bg-emerald-400/5 top-[-80px] left-[-80px]" />

        <div className="relative z-10 flex flex-col lg:flex-row items-start gap-6">
          <div className="flex items-center gap-4">
            <div className="relative">
              <MirrorRing score={score} size="lg" />
              <div className="absolute inset-0 flex items-center justify-center">
                <span className="text-3xl font-bold text-white">{score}</span>
              </div>
            </div>
            <div>
              <p className="text-sm text-zinc-500 mb-1">Reflection Score</p>
              <p className={cn("text-lg font-semibold", statusColor)}>
                {status === "healthy"
                  ? "Your models are healthy"
                  : status === "warning"
                  ? "Some models need attention"
                  : "Action required"}
              </p>
            </div>
          </div>

          <div className="flex-1">
            {isLoading ? (
              <div className="space-y-2">
                <div className="h-4 w-48 bg-white/10 rounded animate-pulse" />
                <div className="h-3 w-32 bg-white/5 rounded animate-pulse" />
              </div>
            ) : error ? (
              <div className="flex items-center gap-2 text-rose-400 text-sm">
                <span>Failed to load</span>
                <button onClick={() => window.location.reload()} className="underline">
                  Retry
                </button>
              </div>
            ) : (
              <>
                <p className="text-zinc-300 text-sm mb-3">{message}</p>
                <div className="flex items-center gap-4 text-xs text-zinc-500">
                  <span className="flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                    Live
                  </span>
                  <span>12 models monitored</span>
                  <span>0 distortions active</span>
                </div>
              </>
            )}

            <button
              onClick={() => setAiOpen(!aiOpen)}
              className="mt-4 flex items-center gap-2 text-sm text-zinc-400 hover:text-emerald-400 transition-colors"
            >
              <Sparkles className="w-4 h-4" />
              Ask AI about your models...
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
