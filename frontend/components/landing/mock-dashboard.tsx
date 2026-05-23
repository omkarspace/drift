"use client";

import { motion } from "framer-motion";
import {
  Activity, Brain, CheckCircle, AlertTriangle, TrendingUp, TrendingDown,
  Cpu, Zap, BarChart2
} from "lucide-react";

const mockMetrics = [
  { label: "Data Drift", value: "12.0%", status: "warning", trend: "up", icon: Activity },
  { label: "Accuracy", value: "95.0%", status: "healthy", trend: "neutral", icon: CheckCircle },
  { label: "Latency P99", value: "148ms", status: "healthy", trend: "down", icon: Zap },
  { label: "Health Score", value: "78/100", status: "warning", trend: "down", icon: Cpu },
];

const mockAlerts = [
  { message: "PSI drift detected on feature 'age'", level: "warning", time: "2m ago" },
  { message: "Accuracy below threshold (< 90%)", level: "critical", time: "14m ago" },
  { message: "Model retrained successfully", level: "success", time: "1h ago" },
];

const mockChartBars = [42, 68, 55, 80, 63, 72, 58, 85, 70, 92, 78, 95];

export function MockDashboard() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 40 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.9, delay: 0.45, ease: [0.22, 1, 0.36, 1] }}
      className="mt-16 w-full max-w-5xl px-4 sm:px-0 mx-auto"
    >
      {/* Browser chrome */}
      <div className="bg-card border relative overflow-hidden rounded-2xl border border-border/40 shadow-[0_30px_80px_-20px_rgba(0,0,0,0.25)] dark:shadow-[0_30px_80px_-20px_rgba(0,0,0,0.65)]">
        {/* Top gradient line */}
        <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-emerald-500/70 to-transparent" />

        {/* Browser bar */}
        <div className="flex items-center gap-3 border-b border-border/30 bg-muted/20 px-4 py-3 backdrop-blur-sm">
          <div className="flex gap-1.5">
            <div className="h-2.5 w-2.5 rounded-full bg-red-400/70" />
            <div className="h-2.5 w-2.5 rounded-full bg-muted-foreground/70" />
            <div className="h-2.5 w-2.5 rounded-full bg-primary/70" />
          </div>
          <div className="flex-1 flex items-center justify-center">
            <div className="rounded-md bg-background/60 border border-border/30 px-4 py-1 text-[11px] text-muted-foreground/60 font-mono min-w-[200px] text-center">
              drift.app/dashboard
            </div>
          </div>
          <div className="flex items-center gap-1 text-muted-foreground/40">
            <BarChart2 className="h-3.5 w-3.5" />
          </div>
        </div>

        {/* Dashboard layout */}
        <div className="p-4 sm:p-5">
          {/* Top bar */}
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold tracking-tight">Model Performance Dashboard</h3>
              <p className="text-[11px] text-muted-foreground/70">iris-classifier · v1.0 · Last updated 2m ago</p>
            </div>
            <div className="flex items-center gap-2">
              <span className="flex items-center gap-1 rounded-full bg-secondary border border-border px-2 py-0.5 text-[10px] text-muted-foreground font-medium">
                <AlertTriangle className="h-2.5 w-2.5" /> 2 Warnings
              </span>
            </div>
          </div>

          {/* Metrics row */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mb-4">
            {mockMetrics.map((metric, i) => {
              const Icon = metric.icon;
              const isWarning = metric.status === "warning";
              return (
                <motion.div
                  key={metric.label}
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 0.6 + i * 0.08 }}
                  className={`rounded-xl border p-3 ${isWarning ? "border-border bg-muted/50" : "border-border/40 bg-background/50"}`}
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-[10px] text-muted-foreground/70 font-medium uppercase tracking-wide">{metric.label}</span>
                    <Icon className={`h-3 w-3 ${isWarning ? "text-muted-foreground" : "text-foreground"}`} />
                  </div>
                  <div className="flex items-end justify-between">
                    <span className={`text-base font-black ${isWarning ? "text-muted-foreground" : "text-foreground"}`}>{metric.value}</span>
                    {metric.trend === "up" && <TrendingUp className="h-3 w-3 text-red-400" />}
                    {metric.trend === "down" && <TrendingDown className="h-3 w-3 text-foreground" />}
                  </div>
                </motion.div>
              );
            })}
          </div>

          {/* Chart + Alerts row */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {/* Chart */}
            <div className="sm:col-span-2 rounded-xl border border-border/40 bg-background/50 p-4">
              <div className="flex items-center justify-between mb-3">
                <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wide">Accuracy Over Time</span>
                <span className="text-[10px] text-muted-foreground/50">Last 12h</span>
              </div>
              <div className="flex items-end gap-1 h-[80px]">
                {mockChartBars.map((h, i) => (
                  <motion.div
                    key={i}
                    initial={{ scaleY: 0 }}
                    animate={{ scaleY: 1 }}
                    transition={{ delay: 0.75 + i * 0.04, ease: "easeOut" }}
                    style={{ height: `${h}%`, originY: 1 }}
                    className={`flex-1 rounded-sm ${h < 70 ? "bg-muted-foreground/50" : "bg-primary/50"}`}
                  />
                ))}
              </div>
              <div className="flex justify-between mt-2">
                <span className="text-[9px] text-muted-foreground/40">00:00</span>
                <span className="text-[9px] text-muted-foreground/40">12:00</span>
              </div>
            </div>

            {/* Alerts */}
            <div className="rounded-xl border border-border/40 bg-background/50 p-4">
              <div className="flex items-center gap-1.5 mb-3">
                <Brain className="h-3 w-3 text-primary" />
                <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wide">Recent Alerts</span>
              </div>
              <div className="space-y-2">
                {mockAlerts.map((alert, i) => (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.9 + i * 0.1 }}
                    className="flex items-start gap-2"
                  >
                    <div className={`mt-0.5 h-1.5 w-1.5 shrink-0 rounded-full ${
                      alert.level === "critical" ? "bg-red-500" :
                      alert.level === "warning" ? "bg-muted-foreground" : "bg-primary"
                    }`} />
                    <div>
                      <p className="text-[10px] text-foreground/80 leading-tight">{alert.message}</p>
                      <p className="text-[9px] text-muted-foreground/50 mt-0.5">{alert.time}</p>
                    </div>
                  </motion.div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
