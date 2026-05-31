"use client";

import { motion } from "framer-motion";
import { useMirrorDifferential } from "@/hooks/use-mirror-differential";
import { useRecentAlerts } from "@/hooks/use-recent-alerts";
import { TrendingDown, Bell, CheckCircle } from "lucide-react";

const container = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.1 },
  },
};

const item = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0 },
};

export function KPIGrid() {
  const { data: diff } = useMirrorDifferential();
  const { data: alerts } = useRecentAlerts();

  const criticalAlerts = alerts?.filter((a) => a.severity === "critical").length ?? 0;
  const warningAlerts = alerts?.filter((a) => a.severity === "warning").length ?? 0;

  const kpis = [
    {
      icon: TrendingDown,
      label: "Mirror Differential",
      value: diff?.value.toFixed(3) ?? "---",
      trend: diff?.trend,
      status: diff?.status ?? "loading",
      subtext: diff?.status === "healthy" ? "within limit" : "exceeds threshold",
    },
    {
      icon: Bell,
      label: "Distortion Alerts",
      value: `${alerts?.length ?? 0} active`,
      trend: null,
      status: criticalAlerts > 0 ? "critical" : warningAlerts > 0 ? "warning" : "healthy",
      subtext: criticalAlerts > 0
        ? `${criticalAlerts} critical, ${warningAlerts} warnings`
        : "No active alerts",
    },
    {
      icon: CheckCircle,
      label: "Auto-Remediations",
      value: "12 this week",
      trend: 3,
      status: "healthy",
      subtext: "100% success rate",
    },
  ];

  return (
    <section className="mb-8">
      <motion.div
        variants={container}
        initial="hidden"
        animate="show"
        className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4"
      >
        {kpis.map((kpi) => {
          const borderColor =
            kpi.status === "healthy"
              ? "border-l-emerald-400"
              : kpi.status === "warning"
              ? "border-l-amber-400"
              : "border-l-rose-400";

          return (
            <motion.div
              key={kpi.label}
              variants={item}
              className={`glass rounded-xl p-4 border-l-4 ${borderColor}`}
            >
              <div className="flex items-center gap-2 mb-2">
                <kpi.icon className="w-4 h-4 text-zinc-400" />
                <span className="text-xs text-zinc-500 uppercase tracking-wider">
                  {kpi.label}
                </span>
              </div>
              <div className="text-2xl font-bold text-white mb-1">
                {kpi.value}
              </div>
              <div className="text-xs text-zinc-400">{kpi.subtext}</div>
              {kpi.trend != null && (
                <div className={`text-xs mt-1 ${kpi.trend >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                  {kpi.trend >= 0 ? '↑' : '↓'} {Math.abs(kpi.trend)}% from yesterday
                </div>
              )}
            </motion.div>
          );
        })}
      </motion.div>
    </section>
  );
}
