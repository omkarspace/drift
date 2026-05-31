"use client";

import { useState, ReactNode } from "react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { useModelHealth } from "@/hooks/use-model-health";
import { OverviewTab } from "./tab-content-overview";
import { DriftTab } from "./tab-content-drift";
import { PerformanceTab } from "./tab-content-performance";
import { QualityTab } from "./tab-content-quality";
import { GovernanceTab } from "./tab-content-governance";

export interface DashboardTab {
  id: string;
  label: string;
}

interface DashboardTabsProps {
  tabs?: DashboardTab[];
  defaultTab?: string;
  children?: (activeTab: string) => ReactNode;
}

const defaultTabs: DashboardTab[] = [
  { id: "overview", label: "Overview" },
  { id: "drift", label: "Drift" },
  { id: "performance", label: "Performance" },
  { id: "quality", label: "Data Quality" },
  { id: "governance", label: "Governance" },
];

export function DashboardTabs({ tabs, defaultTab, children }: DashboardTabsProps) {
  const isCustom = Boolean(children);
  const resolvedTabs = tabs ?? defaultTabs;
  const [activeTab, setActiveTab] = useState(defaultTab ?? resolvedTabs[0]?.id ?? "overview");
  const { data: models, isLoading } = useModelHealth();

  const renderTab = () => {
    if (children) {
      return children(activeTab);
    }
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
      <div className="flex items-center gap-1 bg-white/5 rounded-lg p-1 mb-6 overflow-x-auto">
        {resolvedTabs.map((tab) => (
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
