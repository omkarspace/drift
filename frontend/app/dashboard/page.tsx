"use client";

import { useState } from "react";
import { MirrorPulse } from "@/components/dashboard/mirror-pulse";
import { KPIGrid } from "@/components/dashboard/kpi-grid";
import { DashboardTabs } from "@/components/dashboard/DashboardTabs";
import { AIChat } from "@/components/dashboard/ai-chat";
import { Sparkles } from "lucide-react";

export default function DashboardPage() {
  const [aiOpen, setAiOpen] = useState(false);

  return (
    <>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-white">Dashboard</h1>
          <p className="text-sm text-zinc-400">Real-time model observability</p>
        </div>
        <button
          onClick={() => setAiOpen(true)}
          className="flex items-center gap-2 glass rounded-lg px-4 py-2 text-sm text-zinc-300 hover:text-white transition-colors"
        >
          <Sparkles className="w-4 h-4 text-emerald-400" />
          AI Insights
        </button>
      </div>

      <MirrorPulse />
      <KPIGrid />
      <DashboardTabs />
      <AIChat open={aiOpen} onClose={() => setAiOpen(false)} />
    </>
  );
}
