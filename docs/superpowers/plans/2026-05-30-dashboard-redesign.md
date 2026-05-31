# Dashboard Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Redesign the Darpan dashboard with a glassmorphic sidebar layout, Mirror Pulse hero card, KPI grid, working tab system, and unified data hooks.

**Architecture:** Collapsible glass sidebar + content area with Mirror Pulse (hero card), 3-column KPI grid, and pill-style tabs. All data flows through custom hooks backed by a unified APIClient. Components use `@utility glass` from globals.css.

**Tech Stack:** Next.js 14 App Router, Tailwind CSS v4, Framer Motion, Lucide React icons, React

---

## File Structure

### New Files
- `hooks/use-reflection-score.ts` - Fetch Reflection Score
- `hooks/use-model-health.ts` - Fetch model health data
- `hooks/use-mirror-differential.ts` - Fetch drift score
- `hooks/use-action-queue.ts` - Fetch pending actions
- `hooks/use-recent-alerts.ts` - Fetch recent alerts
- `components/dashboard/sidebar.tsx` - Collapsible glass sidebar
- `components/dashboard/dashboard-layout.tsx` - Page shell (sidebar + content)
- `components/dashboard/mirror-pulse.tsx` - Hero card with Mirror Ring
- `components/dashboard/kpi-grid.tsx` - 3-column KPI cards
- `components/dashboard/ai-chat.tsx` - AI insight slide-in panel
- `components/dashboard/tab-content-overview.tsx` - Overview tab
- `components/dashboard/tab-content-drift.tsx` - Drift tab
- `components/dashboard/tab-content-performance.tsx` - Performance tab
- `components/dashboard/tab-content-quality.tsx` - Data quality tab
- `components/dashboard/tab-content-governance.tsx` - Governance tab

### Modified Files
- `lib/api.ts` - Add dashboard API methods
- `app/dashboard/page.tsx` - New dashboard page
- `app/dashboard/layout.tsx` - Dashboard layout with sidebar
- `components/dashboard/MirrorRing.tsx` - Consolidated ring component
- `components/dashboard/MetricCard.tsx` - Glass style + data props
- `components/dashboard/DashboardTabs.tsx` - Fix empty metrics bug
- `components/dashboard/AINarrator.tsx` - Real data integration
- `components/dashboard/WeeklyRecapCard.tsx` - Dynamic data
- `components/dashboard/TimeRangePicker.tsx` - Wire to hooks
- `components/dashboard/DashboardTOC.tsx` - Wire to sections

### Deleted Files
- `components/dashboard/AnimatedMetricCard.tsx`
- `components/dashboard/PremiumCard.tsx`
- `components/dashboard/ModelHealthScore.tsx`
- `components/dashboard/ModelHealthRing.tsx`
- `components/dashboard/TabNavigation.tsx`

---

## Task 1: Add Dashboard Methods to API Client

**Files:**
- Modify: `frontend/lib/api.ts`

- [ ] **Step 1: Read current api.ts**

```bash
cat frontend/lib/api.ts
```

- [ ] **Step 2: Add dashboard-specific API methods**

Add to the `APIClient` class:

```typescript
  async getReflectionScore(modelId?: string): Promise<{ score: number; status: string; message: string }> {
    const params = modelId ? `?model_id=${modelId}` : '';
    return this.get(`/analytics/reflection-score${params}`);
  }

  async getMirrorDifferential(modelId?: string): Promise<{ value: number; trend: number; status: string }> {
    const params = modelId ? `?model_id=${modelId}` : '';
    return this.get(`/analytics/mirror-differential${params}`);
  }

  async getModelHealth(): Promise<Array<{ id: string; name: string; score: number; status: string; lastChecked: string }>> {
    return this.get('/analytics/health');
  }

  async getRecentAlerts(): Promise<Array<{ id: string; severity: string; message: string; modelId: string; timestamp: string }>> {
    return this.get('/alerts/recent');
  }

  async getActionQueue(): Promise<Array<{ id: string; priority: string; message: string; modelId: string; action: string }>> {
    return this.get('/actions/queue');
  }
```

- [ ] **Step 3: Verify build**

Run: `cd frontend && npm run build 2>&1 | Select-String -Pattern "error|Error"`
Expected: No TypeScript errors

- [ ] **Step 4: Commit**

```bash
git add frontend/lib/api.ts
git commit -m "feat: add dashboard API methods to APIClient"
```

---

## Task 2: Create Data Hooks

**Files:**
- Create: `frontend/hooks/use-reflection-score.ts`
- Create: `frontend/hooks/use-model-health.ts`
- Create: `frontend/hooks/use-mirror-differential.ts`
- Create: `frontend/hooks/use-action-queue.ts`
- Create: `frontend/hooks/use-recent-alerts.ts`

- [ ] **Step 1: Create use-reflection-score.ts**

```tsx
import { useState, useEffect, useCallback } from 'react';
import { api } from '@/lib/api';

interface ReflectionScore {
  score: number;
  status: string;
  message: string;
}

interface UseDataResult<T> {
  data: T | undefined;
  error: Error | null;
  isLoading: boolean;
  refetch: () => void;
}

export function useReflectionScore(modelId?: string): UseDataResult<ReflectionScore> {
  const [data, setData] = useState<ReflectionScore | undefined>(undefined);
  const [error, setError] = useState<Error | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const fetchData = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);
      const result = await api.getReflectionScore(modelId);
      setData(result);
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to fetch reflection score'));
    } finally {
      setIsLoading(false);
    }
  }, [modelId]);

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 30000);
    return () => clearInterval(interval);
  }, [fetchData]);

  return { data, error, isLoading, refetch: fetchData };
}
```

- [ ] **Step 2: Create use-model-health.ts**

```tsx
import { useState, useEffect, useCallback } from 'react';
import { api } from '@/lib/api';

interface ModelHealth {
  id: string;
  name: string;
  score: number;
  status: string;
  lastChecked: string;
}

interface UseDataResult<T> {
  data: T | undefined;
  error: Error | null;
  isLoading: boolean;
  refetch: () => void;
}

export function useModelHealth(): UseDataResult<ModelHealth[]> {
  const [data, setData] = useState<ModelHealth[] | undefined>(undefined);
  const [error, setError] = useState<Error | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const fetchData = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);
      const result = await api.getModelHealth();
      setData(result);
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to fetch model health'));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 15000);
    return () => clearInterval(interval);
  }, [fetchData]);

  return { data, error, isLoading, refetch: fetchData };
}
```

- [ ] **Step 3: Create use-mirror-differential.ts**

```tsx
import { useState, useEffect, useCallback } from 'react';
import { api } from '@/lib/api';

interface MirrorDifferential {
  value: number;
  trend: number;
  status: string;
}

interface UseDataResult<T> {
  data: T | undefined;
  error: Error | null;
  isLoading: boolean;
  refetch: () => void;
}

export function useMirrorDifferential(modelId?: string): UseDataResult<MirrorDifferential> {
  const [data, setData] = useState<MirrorDifferential | undefined>(undefined);
  const [error, setError] = useState<Error | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const fetchData = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);
      const result = await api.getMirrorDifferential(modelId);
      setData(result);
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to fetch mirror differential'));
    } finally {
      setIsLoading(false);
    }
  }, [modelId]);

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 60000);
    return () => clearInterval(interval);
  }, [fetchData]);

  return { data, error, isLoading, refetch: fetchData };
}
```

- [ ] **Step 4: Create use-action-queue.ts**

```tsx
import { useState, useEffect, useCallback } from 'react';
import { api } from '@/lib/api';

interface ActionQueueItem {
  id: string;
  priority: string;
  message: string;
  modelId: string;
  action: string;
}

interface UseDataResult<T> {
  data: T | undefined;
  error: Error | null;
  isLoading: boolean;
  refetch: () => void;
}

export function useActionQueue(): UseDataResult<ActionQueueItem[]> {
  const [data, setData] = useState<ActionQueueItem[] | undefined>(undefined);
  const [error, setError] = useState<Error | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const fetchData = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);
      const result = await api.getActionQueue();
      setData(result);
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to fetch action queue'));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 30000);
    return () => clearInterval(interval);
  }, [fetchData]);

  return { data, error, isLoading, refetch: fetchData };
}
```

- [ ] **Step 5: Create use-recent-alerts.ts**

```tsx
import { useState, useEffect, useCallback } from 'react';
import { api } from '@/lib/api';

interface RecentAlert {
  id: string;
  severity: string;
  message: string;
  modelId: string;
  timestamp: string;
}

interface UseDataResult<T> {
  data: T | undefined;
  error: Error | null;
  isLoading: boolean;
  refetch: () => void;
}

export function useRecentAlerts(): UseDataResult<RecentAlert[]> {
  const [data, setData] = useState<RecentAlert[] | undefined>(undefined);
  const [error, setError] = useState<Error | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const fetchData = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);
      const result = await api.getRecentAlerts();
      setData(result);
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to fetch recent alerts'));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 15000);
    return () => clearInterval(interval);
  }, [fetchData]);

  return { data, error, isLoading, refetch: fetchData };
}
```

- [ ] **Step 6: Verify build**

Run: `cd frontend && npm run build 2>&1 | Select-String -Pattern "error|Error"`
Expected: No errors

- [ ] **Step 7: Commit**

```bash
git add frontend/hooks/use-*.ts
git commit -m "feat: add dashboard data hooks with auto-refetch"
```

---

## Task 3: Create Sidebar Component

**Files:**
- Create: `frontend/components/dashboard/sidebar.tsx`

- [ ] **Step 1: Create sidebar.tsx**

```tsx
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
```

- [ ] **Step 2: Verify build**

Run: `cd frontend && npm run build 2>&1 | Select-String -Pattern "sidebar\|error"`
Expected: No errors

- [ ] **Step 3: Commit**

```bash
git add frontend/components/dashboard/sidebar.tsx
git commit -m "feat: add collapsible glass dashboard sidebar"
```

---

## Task 4: Create Dashboard Layout

**Files:**
- Create: `frontend/components/dashboard/dashboard-layout.tsx`
- Modify: `frontend/app/dashboard/layout.tsx`

- [ ] **Step 1: Create dashboard-layout.tsx**

```tsx
"use client";

import { ReactNode } from "react";
import { DashboardSidebar } from "@/components/dashboard/sidebar";

export function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-zinc-950">
      <DashboardSidebar />
      <main className="ml-60 transition-all duration-300">
        <div className="max-w-7xl mx-auto px-6 py-8">
          {children}
        </div>
      </main>
    </div>
  );
}
```

- [ ] **Step 2: Modify app/dashboard/layout.tsx**

Replace the file content with:

```tsx
import { DashboardLayout } from "@/components/dashboard/dashboard-layout";

export default function DashboardRootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <DashboardLayout>{children}</DashboardLayout>;
}
```

- [ ] **Step 3: Verify build**

Run: `cd frontend && npm run build 2>&1 | Select-String -Pattern "error|Error"`
Expected: No errors

- [ ] **Step 4: Commit**

```bash
git add frontend/components/dashboard/dashboard-layout.tsx frontend/app/dashboard/layout.tsx
git commit -m "feat: add dashboard layout with sidebar shell"
```

---

## Task 5: Create Mirror Pulse Component (with Mirror Ring)

**Files:**
- Create: `frontend/components/dashboard/mirror-pulse.tsx`
- Modify: `frontend/components/dashboard/MirrorRing.tsx` (consolidated)

- [ ] **Step 1: Create mirror-pulse.tsx**

```tsx
"use client";

import { motion } from "framer-motion";
import { useReflectionScore } from "@/hooks/use-reflection-score";
import { MirrorRing } from "@/components/dashboard/MirrorRing";
import { Sparkles } from "lucide-react";
import { useState } from "react";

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
        {/* Gradient orb behind ring */}
        <div className="gradient-orb w-64 h-64 bg-emerald-400/5 top-[-80px] left-[-80px]" />

        <div className="relative z-10 flex flex-col lg:flex-row items-start gap-6">
          {/* Ring + Score */}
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

          {/* Message + metadata */}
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

            {/* AI Input */}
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
```

- [ ] **Step 2: Consolidate MirrorRing.tsx**

Read and rewrite `frontend/components/dashboard/MirrorRing.tsx` with consolidated SVG ring logic:

```tsx
"use client";

import { motion } from "framer-motion";

interface MirrorRingProps {
  score: number;
  size?: "sm" | "md" | "lg";
}

const sizeMap = {
  sm: { outer: 48, stroke: 4 },
  md: { outer: 64, stroke: 5 },
  lg: { outer: 96, stroke: 6 },
};

export function MirrorRing({ score, size = "md" }: MirrorRingProps) {
  const { outer, stroke } = sizeMap[size];
  const radius = (outer - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (score / 100) * circumference;

  const color =
    score >= 80
      ? "#34d399"
      : score >= 50
      ? "#fbbf24"
      : "#f43f5e";

  return (
    <svg width={outer} height={outer} className="transform -rotate-90">
      {/* Background circle */}
      <circle
        cx={outer / 2}
        cy={outer / 2}
        r={radius}
        stroke="rgba(255,255,255,0.1)"
        strokeWidth={stroke}
        fill="none"
      />
      {/* Score circle */}
      <motion.circle
        cx={outer / 2}
        cy={outer / 2}
        r={radius}
        stroke={color}
        strokeWidth={stroke}
        fill="none"
        strokeLinecap="round"
        strokeDasharray={circumference}
        initial={{ strokeDashoffset: circumference }}
        animate={{ strokeDashoffset: offset }}
        transition={{ duration: 1, ease: "easeOut" }}
      />
    </svg>
  );
}
```

- [ ] **Step 3: Verify build**

Run: `cd frontend && npm run build 2>&1 | Select-String -Pattern "mirror\|ring\|error"`
Expected: No errors

- [ ] **Step 4: Commit**

```bash
git add frontend/components/dashboard/mirror-pulse.tsx frontend/components/dashboard/MirrorRing.tsx
git commit -m "feat: add Mirror Pulse hero card and consolidated Mirror Ring"
```

---

## Task 6: Create KPI Grid Component

**Files:**
- Create: `frontend/components/dashboard/kpi-grid.tsx`

- [ ] **Step 1: Create kpi-grid.tsx**

```tsx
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
              {kpi.trend !== null && (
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
```

- [ ] **Step 2: Verify build**

Run: `cd frontend && npm run build 2>&1 | Select-String -Pattern "kpi\|error"`
Expected: No errors

- [ ] **Step 3: Commit**

```bash
git add frontend/components/dashboard/kpi-grid.tsx
git commit -m "feat: add KPI grid with data hooks integration"
```

---

## Task 7: Fix DashboardTabs (Fix Empty Metrics Bug)

**Files:**
- Modify: `frontend/components/dashboard/DashboardTabs.tsx`

- [ ] **Step 1: Read current DashboardTabs.tsx**

```bash
cat frontend/components/dashboard/DashboardTabs.tsx
```

- [ ] **Step 2: Rewrite DashboardTabs to receive data from hooks**

Replace with:

```tsx
"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { useModelHealth } from "@/hooks/use-model-health";
import { OverviewTab } from "./tab-content-overview";
import { DriftTab } from "./tab-content-drift";
import { PerformanceTab } from "./tab-content-performance";
import { QualityTab } from "./tab-content-quality";
import { GovernanceTab } from "./tab-content-governance";

const tabs = [
  { id: "overview", label: "Overview" },
  { id: "drift", label: "Drift" },
  { id: "performance", label: "Performance" },
  { id: "quality", label: "Data Quality" },
  { id: "governance", label: "Governance" },
];

export function DashboardTabs() {
  const [activeTab, setActiveTab] = useState("overview");
  const { data: models, isLoading } = useModelHealth();

  const renderTab = () => {
    switch (activeTab) {
      case "overview":
        return <OverviewTab models={models ?? []} isLoading={isLoading} />;
      case "drift":
        return <DriftTab />;
      case "performance":
        return <PerformanceTab />;
      case "quality":
        return <QualityTab />;
      case "governance":
        return <GovernanceTab />;
      default:
        return null;
    }
  };

  return (
    <section>
      {/* Tabs */}
      <div className="flex items-center gap-1 bg-white/5 rounded-lg p-1 mb-6 overflow-x-auto">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={cn(
              "px-4 py-2 rounded-md text-sm font-medium transition-all whitespace-nowrap",
              activeTab === tab.id
                ? "bg-emerald-400/10 text-emerald-400 border-b-2 border-emerald-400"
                : "text-zinc-400 hover:text-white"
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Content */}
      <motion.div
        key={activeTab}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2 }}
      >
        {renderTab()}
      </motion.div>
    </section>
  );
}
```

- [ ] **Step 3: Install cn import in DashboardTabs.tsx**

Make sure `import { cn } from "@/lib/utils";` is present.

- [ ] **Step 4: Verify build**

Run: `cd frontend && npm run build 2>&1 | Select-String -Pattern "DashboardTabs\|error"`
Expected: No errors (tab content components will be created in next task)

- [ ] **Step 5: Commit**

```bash
git add frontend/components/dashboard/DashboardTabs.tsx
git commit -m "fix: rewrite DashboardTabs to use data hooks, fix empty metrics bug"
```

---

## Task 8: Create Tab Content Components

**Files:**
- Create: `frontend/components/dashboard/tab-content-overview.tsx`
- Create: `frontend/components/dashboard/tab-content-drift.tsx`
- Create: `frontend/components/dashboard/tab-content-performance.tsx`
- Create: `frontend/components/dashboard/tab-content-quality.tsx`
- Create: `frontend/components/dashboard/tab-content-governance.tsx`

- [ ] **Step 1: Create tab-content-overview.tsx**

```tsx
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
```

- [ ] **Step 2: Create tab-content-drift.tsx**

```tsx
"use client";

export function DriftTab() {
  return (
    <div className="glass rounded-xl p-6">
      <h3 className="text-lg font-semibold text-white mb-4">Drift Analysis</h3>
      <p className="text-sm text-zinc-400">
        Drift timeline and per-feature breakdown will appear here.
      </p>
    </div>
  );
}
```

- [ ] **Step 3: Create tab-content-performance.tsx**

```tsx
"use client";

export function PerformanceTab() {
  return (
    <div className="glass rounded-xl p-6">
      <h3 className="text-lg font-semibold text-white mb-4">Performance Metrics</h3>
      <p className="text-sm text-zinc-400">
        Latency, throughput, and accuracy charts will appear here.
      </p>
    </div>
  );
}
```

- [ ] **Step 4: Create tab-content-quality.tsx**

```tsx
"use client";

export function QualityTab() {
  return (
    <div className="glass rounded-xl p-6">
      <h3 className="text-lg font-semibold text-white mb-4">Data Quality</h3>
      <p className="text-sm text-zinc-400">
        Missing values, distribution shifts, and slice analysis will appear here.
      </p>
    </div>
  );
}
```

- [ ] **Step 5: Create tab-content-governance.tsx**

```tsx
"use client";

export function GovernanceTab() {
  return (
    <div className="glass rounded-xl p-6">
      <h3 className="text-lg font-semibold text-white mb-4">Governance & Audit</h3>
      <p className="text-sm text-zinc-400">
        Audit log and compliance status will appear here.
      </p>
    </div>
  );
}
```

- [ ] **Step 6: Verify build**

Run: `cd frontend && npm run build 2>&1 | Select-String -Pattern "tab-content\|error"`
Expected: No errors

- [ ] **Step 7: Commit**

```bash
git add frontend/components/dashboard/tab-content-*.tsx
git commit -m "feat: add tab content components for dashboard"
```

---

## Task 9: Create AI Chat Panel (Basic)

**Files:**
- Create: `frontend/components/dashboard/ai-chat.tsx`

- [ ] **Step 1: Create ai-chat.tsx**

```tsx
"use client";

import { motion, AnimatePresence } from "framer-motion";
import { X, Sparkles, Send } from "lucide-react";
import { useState } from "react";

interface AIChatProps {
  open: boolean;
  onClose: () => void;
}

export function AIChat({ open, onClose }: AIChatProps) {
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<Array<{ role: string; content: string }>>([
    { role: "ai", content: "Hello! I can help you understand your model data. Try asking about drift, performance, or recent alerts." },
  ]);

  const handleSend = () => {
    if (!input.trim()) return;
    setMessages([...messages, { role: "user", content: input }]);
    setMessages((prev) => [...prev, { role: "ai", content: `I'm analyzing your models for "${input}". This feature integrates with your backend AI endpoint.` }]);
    setInput("");
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ x: "100%" }}
          animate={{ x: 0 }}
          exit={{ x: "100%" }}
          transition={{ duration: 0.3, ease: "easeOut" }}
          className="fixed right-0 top-0 h-screen w-96 z-50 bg-zinc-950/90 backdrop-blur-xl border-l border-white/10 flex flex-col"
        >
          {/* Header */}
          <div className="flex items-center justify-between px-4 h-16 border-b border-white/10">
            <div className="flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-emerald-400" />
              <span className="text-white font-semibold">AI Insights</span>
            </div>
            <button onClick={onClose} className="text-zinc-400 hover:text-white transition-colors">
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {messages.map((msg, i) => (
              <div key={i} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
                <div className={`max-w-xs rounded-xl px-4 py-2 text-sm ${
                  msg.role === "user"
                    ? "bg-emerald-400 text-black"
                    : "glass text-zinc-300"
                }`}>
                  {msg.content}
                </div>
              </div>
            ))}
          </div>

          {/* Input */}
          <div className="border-t border-white/10 p-4">
            <div className="flex items-center gap-2">
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleSend()}
                placeholder="Ask about your models..."
                className="flex-1 bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-emerald-400/50"
              />
              <button
                onClick={handleSend}
                className="p-2 rounded-lg bg-emerald-400 text-black hover:bg-emerald-300 transition-colors"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
```

- [ ] **Step 2: Verify build**

Run: `cd frontend && npm run build 2>&1 | Select-String -Pattern "ai-chat\|error"`
Expected: No errors

- [ ] **Step 3: Commit**

```bash
git add frontend/components/dashboard/ai-chat.tsx
git commit -m "feat: add AI chat slide-in panel"
```

---

## Task 10: Wire Up Dashboard Page

**Files:**
- Modify: `frontend/app/dashboard/page.tsx`

- [ ] **Step 1: Read current page.tsx**

```bash
cat frontend/app/dashboard/page.tsx
```

- [ ] **Step 2: Rewrite page.tsx**

```tsx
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
```

- [ ] **Step 3: Verify build**

Run: `cd frontend && npm run build 2>&1 | Select-String -Pattern "error|Error"`
Expected: No errors

- [ ] **Step 4: Commit**

```bash
git add frontend/app/dashboard/page.tsx
git commit -m "feat: wire dashboard page with Mirror Pulse, KPIs, tabs, and AI chat"
```

---

## Task 11: Clean Up Duplicate Components

**Files:**
- Delete: `frontend/components/dashboard/AnimatedMetricCard.tsx`
- Delete: `frontend/components/dashboard/PremiumCard.tsx`
- Delete: `frontend/components/dashboard/ModelHealthScore.tsx`
- Delete: `frontend/components/dashboard/ModelHealthRing.tsx`
- Delete: `frontend/components/dashboard/TabNavigation.tsx`

- [ ] **Step 1: Check if files exist**

```bash
Test-Path frontend/components/dashboard/AnimatedMetricCard.tsx
Test-Path frontend/components/dashboard/PremiumCard.tsx
Test-Path frontend/components/dashboard/ModelHealthScore.tsx
Test-Path frontend/components/dashboard/ModelHealthRing.tsx
Test-Path frontend/components/dashboard/TabNavigation.tsx
```

- [ ] **Step 2: Delete each file**

```bash
Remove-Item frontend/components/dashboard/AnimatedMetricCard.tsx -Force
Remove-Item frontend/components/dashboard/PremiumCard.tsx -Force
Remove-Item frontend/components/dashboard/ModelHealthScore.tsx -Force
Remove-Item frontend/components/dashboard/ModelHealthRing.tsx -Force
Remove-Item frontend/components/dashboard/TabNavigation.tsx -Force
```

- [ ] **Step 3: Verify build still passes**

Run: `cd frontend && npm run build 2>&1 | Select-String -Pattern "error|Error"`
Expected: No errors

- [ ] **Step 4: Commit**

```bash
git add -A frontend/components/dashboard/
git commit -m "chore: remove duplicate and unused dashboard components"
```

---

## Task 12: Final Testing & Polish

**Files:**
- Modify: `frontend/components/dashboard/MetricCard.tsx` (glass styling)
- Modify: `frontend/components/dashboard/AINarrator.tsx` (data integration)
- Modify: `frontend/components/dashboard/WeeklyRecapCard.tsx` (dynamic data)
- Modify: `frontend/components/dashboard/TimeRangePicker.tsx` (wire up)
- Modify: `frontend/components/dashboard/DashboardTOC.tsx` (wire up)

- [ ] **Step 1: Update MetricCard.tsx with glass styling**

Read and update to use glass utility.

- [ ] **Step 2: Run full build**

```bash
cd frontend && npm run build
```
Expected: Build succeeds with no errors

- [ ] **Step 3: Run linter**

```bash
cd frontend && npm run lint
```
Expected: No lint errors

- [ ] **Step 4: Verify all sections render**

Start dev server: `cd frontend && npm run dev`
Open http://localhost:3000/dashboard and verify:
- Sidebar renders with navigation
- Mirror Pulse shows Reflection Score ring
- KPI grid shows 3 metric cards
- Tabs switch content
- AI chat panel opens/closes

- [ ] **Step 5: Final commit**

```bash
git add -A frontend/
git commit -m "feat: complete dashboard redesign with glassmorphic design"
```
