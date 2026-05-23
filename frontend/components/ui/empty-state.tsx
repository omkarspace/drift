"use client";

import { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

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
    title: "text-xl font-semibold",
    desc: "text-sm",
    padding: "p-12",
  },
  lg: {
    iconWrap: "h-20 w-20 rounded-2xl",
    icon: "h-10 w-10",
    title: "text-2xl font-semibold tracking-tight",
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
}: EmptyStateProps) {
  const cfg = sizeConfig[size];

  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center text-center rounded-xl border bg-card",
        cfg.padding,
        className
      )}
    >
      {/* Icon */}
      <div
        className={cn(
          "flex items-center justify-center mb-6 bg-muted",
          cfg.iconWrap
        )}
      >
        <Icon className={cn(cfg.icon, "text-muted-foreground")} />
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
            <Button onClick={action.onClick}>
              {action.label}
            </Button>
          )}
          {secondaryAction && (
            <Button variant="outline" onClick={secondaryAction.onClick}>
              {secondaryAction.label}
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
