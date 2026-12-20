"use client";

import { useState } from "react";
import { 
  Copy, 
  Check, 
  TrendingUp, 
  TrendingDown, 
  Activity, 
  Brain,
  Zap,
  BarChart3
} from "lucide-react";
import { useActionPriority } from "@/hooks/use-action-priority";
import { Action } from "@/features/actions/types";
const mockActions: Action[] = [];

interface WeeklyStats {
  totalModels: number;
  activeModels: number;
  remediations: number;
  lossPrevented: number;
  systemFidelity: number;
  fidelityChange: number;
  alertsTriggered: number;
  avgDrift: number;
}

const mockWeeklyStats: WeeklyStats = {
  totalModels: 42,
  activeModels: 38,
  remediations: 3,
  lossPrevented: 40000,
  systemFidelity: 98,
  fidelityChange: 2,
  alertsTriggered: 12,
  avgDrift: 4.2
};

// Narrative summary - more human
const getWeeklyNarrative = (stats: WeeklyStats) => {
  return `This week, your ML models handled ${(stats.activeModels * 1000).toLocaleString()} predictions. 
The fraud model caught an unusual spike in transactions and automatically retrained — preventing an estimated ₹${(stats.lossPrevented).toLocaleString()} in potential losses. 
System fidelity is at ${stats.systemFidelity}% — up ${stats.fidelityChange}% from last week.`;
};

const topIssues = [
  { model: 'Sentinel Fraud', issue: 'Transaction spike detected', status: 'Resolved', action: 'Auto-retrain completed' },
  { model: 'Lumina LLM', issue: 'Hallucination rate increased', status: 'Monitoring', action: 'Rollback ready' },
  { model: 'Nexus Churn', issue: 'User behavior shifted', status: 'Investigating', action: 'Waiting for labels' }
];

export function WeeklyRecapCard() {
  const [copied, setCopied] = useState(false);
  const { actions } = useActionPriority(mockActions);
  
  const stats = mockWeeklyStats;
  
  const generateSlackFormat = () => {
    return `*📊 Weekly Darpan Recap*
━━━━━━━━━━━━━━━━━━━━━━
*System Fidelity:* ${stats.systemFidelity}% ${stats.fidelityChange > 0 ? '▲' : '▼'} ${Math.abs(stats.fidelityChange)}%
*Models Monitored:* ${stats.totalModels} (${stats.activeModels} active)
*Remediations:* ${stats.remediations} automated
*Loss Prevented:* $${stats.lossPrevented.toLocaleString()}
━━━━━━━━━━━━━━━━━━━━━━
*Top Issues:*
${topIssues.map((issue, i) => `${i + 1}. ${issue.model}: ${issue.issue} [${issue.status}]`).join('\n')}
━━━━━━━━━━━━━━━━━━━━━━
*Alerts:* ${stats.alertsTriggered} triggered | *Avg Drift:* ${stats.avgDrift}%
_Dashboard: ${typeof window !== 'undefined' ? window.location.origin : ''}/dashboard_`;
  };
  
  const generateMarkdownFormat = () => {
    return `## 📊 Weekly Darpan Recap

| Metric | Value |
|--------|-------|
| System Fidelity | ${stats.systemFidelity}% ${stats.fidelityChange > 0 ? '▲' : '▼'} ${Math.abs(stats.fidelityChange)}% |
| Models Monitored | ${stats.totalModels} (${stats.activeModels} active) |
| Automated Remediations | ${stats.remediations} |
| Estimated Loss Prevented | $${stats.lossPrevented.toLocaleString()} |
| Alerts Triggered | ${stats.alertsTriggered} |
| Avg Drift | ${stats.avgDrift}% |

### Top Issues

${topIssues.map((issue, i) => `**${i + 1}. ${issue.model}**
- Issue: ${issue.issue}
- Status: ${issue.status}
- Action: ${issue.action}`).join('\n\n')}
`;
  };
  
  const handleCopy = async (format: 'slack' | 'markdown') => {
    const text = format === 'slack' ? generateSlackFormat() : generateMarkdownFormat();
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  
  return (
    <div className="rounded-xl border border-border bg-card overflow-hidden">
      {/* Header - Narrative style */}
      <div className="p-4 border-b border-border/50 bg-gradient-to-r from-muted/50 to-transparent">
        <div className="flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <BarChart3 className="h-5 w-5 text-muted-foreground" />
              <h3 className="font-semibold">This Week</h3>
            </div>
            <p className="text-sm text-muted-foreground leading-relaxed max-w-xl">
              {getWeeklyNarrative(stats)}
            </p>
          </div>
          <div className="flex gap-2">
<button
            onClick={() => handleCopy('slack')}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-border rounded-lg hover:bg-muted transition-colors"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-foreground" /> : <Copy className="h-3.5 w-3.5" />}
            Slack
          </button>
          <button
            onClick={() => handleCopy('markdown')}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-border rounded-lg hover:bg-muted transition-colors"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-foreground" /> : <Copy className="h-3.5 w-3.5" />}
            Markdown
          </button>
        </div>
        </div>
      </div>
      
      {/* Stats Grid */}
      <div className="p-4 space-y-4">
        {/* Main Stats Row */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {/* System Fidelity */}
          <div className="p-3 rounded-lg bg-muted/30 border border-border/50">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs text-muted-foreground">System Fidelity</span>
              {stats.fidelityChange > 0 ? (
                <TrendingUp className="h-3.5 w-3.5 text-foreground" />
              ) : (
                <TrendingDown className="h-3.5 w-3.5 text-destructive" />
              )}
            </div>
            <div className="flex items-baseline gap-1">
              <span className="text-2xl font-bold">{stats.systemFidelity}%</span>
              <span className={`text-xs ${stats.fidelityChange > 0 ? 'text-foreground' : 'text-destructive'}`}>
                {stats.fidelityChange > 0 ? '+' : ''}{stats.fidelityChange}%
              </span>
            </div>
          </div>
          
          {/* Models */}
          <div className="p-3 rounded-lg bg-muted/30 border border-border/50">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs text-muted-foreground">Active Models</span>
              <Brain className="h-3.5 w-3.5 text-muted-foreground" />
            </div>
            <div className="flex items-baseline gap-1">
              <span className="text-2xl font-bold">{stats.activeModels}</span>
              <span className="text-xs text-muted-foreground">/ {stats.totalModels}</span>
            </div>
          </div>
          
          {/* Remediations */}
          <div className="p-3 rounded-lg bg-muted/30 border border-border/50">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs text-muted-foreground">Auto Remediations</span>
              <Zap className="h-3.5 w-3.5 text-muted-foreground" />
            </div>
            <div className="flex items-baseline gap-1">
              <span className="text-2xl font-bold">{stats.remediations}</span>
              <span className="text-xs text-muted-foreground">this week</span>
            </div>
          </div>
          
          {/* Loss Prevented */}
          <div className="p-3 rounded-lg bg-muted/30 border border-border/50">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs text-muted-foreground">Loss Prevented</span>
              <Activity className="h-3.5 w-3.5 text-foreground" />
            </div>
            <div className="flex items-baseline gap-1">
              <span className="text-2xl font-bold text-foreground">${(stats.lossPrevented / 1000).toFixed(0)}k</span>
              <span className="text-xs text-muted-foreground">est.</span>
            </div>
          </div>
        </div>
        
        {/* Top Issues */}
        <div>
          <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">
            Top Issues Resolved This Week
          </h4>
          <div className="space-y-2">
            {topIssues.map((issue, i) => (
              <div 
                key={i}
                className="flex items-center justify-between p-3 rounded-lg border border-border/50 bg-muted/20"
              >
                <div className="flex items-center gap-3">
                  <div className={`
                    w-2 h-2 rounded-full
                    ${issue.status === 'Resolved' ? 'bg-primary' : ''}
                    ${issue.status === 'Monitoring' ? 'bg-muted-foreground' : ''}
                    ${issue.status === 'Investigating' ? 'bg-primary' : ''}
                  `} />
                  <div>
                    <p className="text-sm font-medium">{issue.model}</p>
                    <p className="text-xs text-muted-foreground">{issue.issue}</p>
                  </div>
                </div>
                <div className="text-right">
                  <span className={`
                    text-[10px] font-medium px-2 py-0.5 rounded uppercase
                    ${issue.status === 'Resolved' ? 'bg-secondary text-foreground' : ''}
                    ${issue.status === 'Monitoring' ? 'bg-secondary text-muted-foreground' : ''}
                    ${issue.status === 'Investigating' ? 'bg-primary/10 text-primary' : ''}
                  `}>
                    {issue.status}
                  </span>
                  <p className="text-[10px] text-muted-foreground mt-1">{issue.action}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
      
      {/* Footer - Screenshot hint */}
      <div className="px-4 py-2 bg-muted/20 border-t border-border/50 text-center">
        <p className="text-[10px] text-muted-foreground">
          💡 Perfect for screenshots — crop to include just the card for Slack/Jira
        </p>
      </div>
    </div>
  );
}

// Compact version for inline use
export function CompactRecap() {
  const stats = mockWeeklyStats;
  
  return (
    <div className="inline-flex items-center gap-4 px-4 py-2 rounded-lg border border-border bg-card text-sm">
      <div className="flex items-center gap-2">
        <span className="text-muted-foreground">Fidelity:</span>
        <span className="font-bold text-foreground">{stats.systemFidelity}%</span>
        <TrendingUp className="h-3.5 w-3.5 text-foreground" />
      </div>
      <div className="w-px h-4 bg-border" />
      <div className="flex items-center gap-2">
        <span className="text-muted-foreground">Models:</span>
        <span className="font-bold">{stats.activeModels}/{stats.totalModels}</span>
      </div>
      <div className="w-px h-4 bg-border" />
      <div className="flex items-center gap-2">
        <span className="text-muted-foreground">Fixed:</span>
        <span className="font-bold text-muted-foreground">{stats.remediations}</span>
      </div>
      <div className="w-px h-4 bg-border" />
      <div className="flex items-center gap-2">
        <span className="text-muted-foreground">Saved:</span>
        <span className="font-bold text-foreground">${(stats.lossPrevented / 1000).toFixed(0)}k</span>
      </div>
    </div>
  );
}