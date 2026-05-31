"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import {
  LayoutDashboard,
  Activity,
  Heart,
  Box,
  MessageSquare,
  FileText,
  Bell,
  Shield,
  Settings,
  Zap,
  ChevronLeft,
  ChevronRight,
  User,
} from "lucide-react";

const navGroups = [
  {
    label: "Monitor",
    items: [
      { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
      { label: "Drift", href: "/drift", icon: Activity },
      { label: "Health", href: "/health", icon: Heart },
    ],
  },
  {
    label: "Analyze",
    items: [
      { label: "Models", href: "/models", icon: Box },
      { label: "LLM", href: "/llm", icon: MessageSquare },
      { label: "Eval", href: "/eval", icon: FileText },
      { label: "Prompts", href: "/prompts", icon: FileText },
    ],
  },
  {
    label: "Manage",
    items: [
      { label: "Alerts", href: "/alerts/rules", icon: Bell },
      { label: "Remediation", href: "/remediation", icon: Zap },
      { label: "Governance", href: "/governance", icon: Shield },
      { label: "Settings", href: "/settings", icon: Settings },
    ],
  },
];

export function DashboardSidebar() {
  const [collapsed, setCollapsed] = useState(false);
  const pathname = usePathname();

  return (
    <aside
      className={cn(
        "fixed left-0 top-0 h-screen z-40 transition-all duration-300 bg-zinc-950/60 backdrop-blur-xl border-r border-white/10 flex flex-col",
        collapsed ? "w-16" : "w-60"
      )}
    >
      {/* Logo */}
      <div className="flex items-center gap-2 px-4 h-16 border-b border-white/10">
        <div className="w-8 h-8 rounded-lg bg-emerald-400 flex items-center justify-center flex-shrink-0">
          <span className="text-black font-bold text-sm">D</span>
        </div>
        {!collapsed && (
          <span className="text-white font-bold text-lg tracking-tight">
            Darpan
          </span>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto py-4 px-2 space-y-6">
        {navGroups.map((group) => (
          <div key={group.label}>
            {!collapsed && (
              <p className="text-xs uppercase tracking-widest text-zinc-500 px-2 mb-2">
                {group.label}
              </p>
            )}
            <ul className="space-y-1">
              {group.items.map((item) => {
                const Icon = item.icon;
                const isActive = pathname === item.href;
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      className={cn(
                        "flex items-center gap-3 px-2 py-2 rounded-lg text-sm transition-colors relative",
                        isActive
                          ? "text-white bg-white/10 border-l-2 border-l-emerald-400"
                          : "text-zinc-400 hover:text-white hover:bg-white/5"
                      )}
                    >
                      <Icon className="w-5 h-5 flex-shrink-0" />
                      {!collapsed && <span>{item.label}</span>}
                      {isActive && collapsed && (
                        <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-6 bg-emerald-400 rounded-r" />
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      {/* Collapse Toggle */}
      <div className="border-t border-white/10 p-2">
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="w-full flex items-center justify-center gap-2 py-2 rounded-lg text-zinc-400 hover:text-white hover:bg-white/5 transition-colors"
        >
          {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          {!collapsed && <span className="text-sm">Collapse</span>}
        </button>
      </div>

      {/* User */}
      <div className="border-t border-white/10 p-3">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-emerald-400/20 flex items-center justify-center flex-shrink-0">
            <User className="w-4 h-4 text-emerald-400" />
          </div>
          {!collapsed && (
            <div className="text-sm">
              <p className="text-white font-medium">Workspace</p>
              <p className="text-zinc-500 text-xs">Free plan</p>
            </div>
          )}
        </div>
      </div>
    </aside>
  );
}
