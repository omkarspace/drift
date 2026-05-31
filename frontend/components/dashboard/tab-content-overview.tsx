"use client";

import { motion } from "framer-motion";
import { MirrorRing } from "@/components/dashboard/MirrorRing";

interface ModelHealth {
  id: string;
  name: string;
  score: number;
  status: string;
  lastChecked: string;
}

interface OverviewTabProps {
  models: ModelHealth[];
  isLoading: boolean;
}

export function OverviewTab({ models, isLoading }: OverviewTabProps) {
  if (isLoading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="glass rounded-xl p-4 animate-pulse">
            <div className="h-4 w-24 bg-white/10 rounded mb-3" />
            <div className="h-16 w-16 bg-white/5 rounded-full mx-auto" />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
        {models.map((model, i) => (
          <motion.div
            key={model.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.05 }}
            className="glass rounded-xl p-4 flex items-center gap-4"
          >
            <div className="relative flex-shrink-0">
              <MirrorRing score={model.score} size="sm" />
              <div className="absolute inset-0 flex items-center justify-center">
                <span className="text-xs font-bold text-white">{model.score}</span>
              </div>
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-white truncate">{model.name}</p>
              <p className={`text-xs ${model.status === "healthy" ? "text-emerald-400" : model.status === "warning" ? "text-amber-400" : "text-rose-400"}`}>
                {model.status}
              </p>
              <p className="text-xs text-zinc-500">Last checked: {model.lastChecked}</p>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
