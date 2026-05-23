"use client";

import { useState } from "react";
import { 
  LayoutDashboard, 
  LineChart, 
  Gauge, 
  Database, 
  Workflow, 
  Shield,
  ChevronRight
} from "lucide-react";
import { OverviewTab } from "./overview-tab";
import { AnalyticsTab } from "./analytics-tab";
import { PerformanceTab } from "./performance-tab";
import { DataQualityTab } from "./data-quality-tab";
import { InferenceTab } from "./inference-tab";
import { GovernanceTab } from "./governance-tab";

interface DashboardTabsProps {
  className?: string;
}

const tabs = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard, description: 'Action Queue & Insights' },
  { id: 'analytics', label: 'Analytics', icon: LineChart, description: 'Root Cause Explorer' },
  { id: 'performance', label: 'Performance', icon: Gauge, description: 'Fidelity Engine' },
  { id: 'data-quality', label: 'Data Quality', icon: Database, description: 'Upstream Health' },
  { id: 'inference', label: 'Inference', icon: Workflow, description: 'Live Feed' },
  { id: 'governance', label: 'Governance', icon: Shield, description: 'Audit Trail' },
];

export function DashboardTabs({ className }: DashboardTabsProps) {
  const [activeTab, setActiveTab] = useState('overview');
  
  const renderTab = () => {
    switch (activeTab) {
      case 'overview':
        return <OverviewTab metrics={{}} metricsLoading={false} selectedModel="all" />;
      case 'analytics':
        return <AnalyticsTab selectedModel="all" />;
      case 'performance':
        return <PerformanceTab />;
      case 'data-quality':
        return <DataQualityTab />;
      case 'inference':
        return <InferenceTab />;
      case 'governance':
        return <GovernanceTab />;
      default:
        return <OverviewTab metrics={{}} metricsLoading={false} selectedModel="all" />;
    }
  };
  
  return (
    <div className={className}>
      {/* Tab Navigation */}
      <div className="border-b border-border mb-6">
        <nav className="flex gap-1 -mb-px overflow-x-auto" aria-label="Tabs">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`
                  flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition-colors
                  whitespace-nowrap
                  ${isActive 
                    ? 'border-primary text-foreground' 
                    : 'border-transparent text-muted-foreground hover:text-foreground hover:border-border'
                  }
                `}
              >
                <Icon className={`h-4 w-4 ${isActive ? 'text-primary' : 'text-muted-foreground'}`} />
                <span>{tab.label}</span>
                {isActive && (
                  <span className="text-[10px] text-muted-foreground ml-1">
                    {tab.description}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>
      
      {/* Tab Content */}
      <div className="animate-fade-in">
        {renderTab()}
      </div>
    </div>
  );
}

// Compact version that can be used in other pages
export function TabNavigation({ activeTab, onTabChange }: { activeTab: string; onTabChange: (tab: string) => void }) {
  return (
    <nav className="flex gap-1" aria-label="Tabs">
      {tabs.map((tab) => {
        const Icon = tab.icon;
        const isActive = activeTab === tab.id;
        
        return (
          <button
            key={tab.id}
            onClick={() => onTabChange(tab.id)}
            className={`
              flex items-center gap-2 px-3 py-2 text-sm font-medium rounded-lg transition-colors
              ${isActive 
                ? 'bg-primary/10 text-primary' 
                : 'text-muted-foreground hover:bg-muted hover:text-foreground'
              }
            `}
          >
            <Icon className="h-4 w-4" />
            <span>{tab.label}</span>
            <ChevronRight className={`h-3 w-3 transition-transform ${isActive ? 'rotate-90' : ''}`} />
          </button>
        );
      })}
    </nav>
  );
}