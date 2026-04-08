"use client";

import { motion } from "framer-motion";
import { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: {
    label: string;
    onClick: () => void;
  };
  secondaryAction?: {
    label: string;
    onClick: () => void;
  };
  className?: string;
  size?: "sm" | "md" | "lg";
  accentColor?: string;
}

const sizeConfig = {
  sm: {
    iconWrap: "h-12 w-12 rounded-xl",
    icon: "h-6 w-6",
    title: "text-base font-semibold",
    desc: "text-xs",
    padding: "p-8",
  },
  md: {
    iconWrap: "h-16 w-16 rounded-2xl",
    icon: "h-8 w-8",
    title: "text-xl font-bold",
    desc: "text-sm",
    padding: "p-12",
  },
  lg: {
    iconWrap: "h-20 w-20 rounded-[1.5rem]",
    icon: "h-10 w-10",
    title: "text-2xl font-black tracking-tight",
    desc: "text-base",
    padding: "p-16",
  },
};

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  secondaryAction,
  className,
  size = "md",
  accentColor = "oklch(0.65 0.2 160)",
}: EmptyStateProps) {
  const cfg = sizeConfig[size];

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.97 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
      className={cn(
        "glass-strong flex flex-col items-center justify-center text-center rounded-2xl border border-border/30",
        cfg.padding,
        className
      )}
    >
      {/* Icon */}
      <div
        className={cn(
          "relative flex items-center justify-center mb-6 overflow-hidden",
          cfg.iconWrap
        )}
        style={{
          background: `color-mix(in oklch, ${accentColor} 12%, transparent)`,
          border: `1px solid color-mix(in oklch, ${accentColor} 25%, transparent)`,
        }}
      >
        {/* inner shimmer */}
        <div
          className="absolute inset-0 bg-gradient-to-br from-white/10 to-transparent"
          aria-hidden
        />
        <Icon
          className={cn(cfg.icon, "relative z-10")}
          style={{ color: accentColor }}
        />
      </div>

      {/* Text */}
      <h3 className={cn(cfg.title, "mb-2")}>{title}</h3>
      <p className={cn(cfg.desc, "text-muted-foreground max-w-sm text-balance mb-8")}>
        {description}
      </p>

      {/* Actions */}
      {(action || secondaryAction) && (
        <div className="flex flex-wrap items-center justify-center gap-3">
          {action && (
            <button
              onClick={action.onClick}
              className="relative overflow-hidden rounded-xl px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-all hover:scale-105 active:scale-95"
              style={{
                background: `linear-gradient(135deg, ${accentColor}, color-mix(in oklch, ${accentColor} 80%, oklch(0.5 0.2 240)))`,
              }}
            >
              <span className="absolute inset-0 bg-white/10 opacity-0 hover:opacity-100 transition-opacity" />
              {action.label}
            </button>
          )}
          {secondaryAction && (
            <button
              onClick={secondaryAction.onClick}
              className="rounded-xl border border-border/60 px-5 py-2.5 text-sm font-medium text-muted-foreground hover:text-foreground hover:border-border transition-all hover:scale-105 active:scale-95"
            >
              {secondaryAction.label}
            </button>
          )}
        </div>
      )}
    </motion.div>
  );
}
