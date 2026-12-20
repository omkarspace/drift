"use client";

import { useRouter } from "next/navigation";
import { ChevronRight, Zap, Search, Clock, TrendingUp, AlertTriangle } from "lucide-react";
import { Action } from "@/features/actions/types";

interface ActionItemProps {
  action: Action;
  onClick: () => void;
}

// Human-readable impact messages
const getImpactMessage = (action: Action): string => {
  switch (action.domain) {
    case 'fraud':
      return `Could increase false positives by ${(action.driftPercent * 3).toFixed(0)}%`;
    case 'churn':
      return `${(action.driftPercent * 10).toFixed(0)}% more users at risk of leaving`;
    case 'llm':
      return `May generate ${action.driftPercent.toFixed(0)}% more inaccurate responses`;
    case 'pricing':
      return `Could underprice by ~${(action.driftPercent * 2).toFixed(1)}% on average`;
    case 'inventory':
      return `Forecast accuracy may drop by ${(action.driftPercent * 8).toFixed(0)}%`;
    default:
      return `Model performance may degrade`;
  }
};

// Get specific action text
const getActionText = (action: Action): string => {
  switch (action.actionType) {
    case 'retrain':
      return `Retrain on last 4-hour data slice`;
    case 'rollback':
      return `Rollback to previous checkpoint`;
    case 'investigate':
      return `Review ${Math.round(action.driftPercent * 10)} flagged predictions`;
    case 'retune':
      return `Calibrate with new price baseline`;
    default:
      return `Review and take action`;
  }
};

export function ActionItem({ action, onClick }: ActionItemProps) {
  const router = useRouter();
  
  const handleInvestigate = (e: React.MouseEvent) => {
    e.stopPropagation();
    router.push(`/drift?modelId=${action.modelId}&why=${encodeURIComponent(action.driftMetric)}&range=4h&source=action-queue`);
  };
  
  // Priority styling - more aggressive differentiation
  const getPriorityStyle = () => {
    if (action.priority === 'high') {
      return {
        badge: 'bg-red-500/10 text-red-400 border-red-500/20',
        border: 'border-red-500/30',
        bg: 'bg-red-500/5',
        icon: 'text-red-400'
      };
    }
    if (action.priority === 'medium') {
      return {
        badge: 'bg-secondary text-muted-foreground border-border',
        border: 'border-border',
        bg: 'bg-muted/50',
        icon: 'text-muted-foreground'
      };
    }
    return {
      badge: 'bg-primary/10 text-primary border-blue-500/20',
      border: 'border-blue-500/20',
      bg: 'bg-primary/5',
      icon: 'text-primary'
    };
  };
  
  const priorityStyle = getPriorityStyle();
  
  // Priority label - more urgent
  const getPriorityLabel = () => {
    if (action.priority === 'high') return 'CRITICAL';
    if (action.priority === 'medium') return 'WARNING';
    return 'MONITOR';
  };
  
  return (
    <button
      onClick={onClick}
      className={`w-full text-left group relative overflow-hidden rounded-xl border ${priorityStyle.border} ${priorityStyle.bg} p-5 hover:border-border/80 transition-all`}
    >
      <div className="relative">
        {/* Header: Priority + Model */}
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-3">
            {/* Priority indicator */}
            <div className={`w-2 h-2 rounded-full ${action.priority === 'high' ? 'bg-red-500 animate-pulse' : action.priority === 'medium' ? 'bg-muted-foreground' : 'bg-primary'}`} />
            <span className="font-semibold text-foreground">{action.modelName}</span>
            <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider border ${priorityStyle.badge}`}>
              {getPriorityLabel()}
            </span>
          </div>
        </div>
        
        {/* Main insight - human first */}
        <div className="mb-4">
          <h3 className="text-base font-medium text-foreground mb-2">
            {action.why.split('.')[0]}.
          </h3>
          <p className="text-sm text-muted-foreground">
            {action.why.split('.').slice(1).join('.')}
          </p>
        </div>
        
        {/* Impact - concrete and specific */}
        <div className="flex items-center gap-2 mb-4 p-3 rounded-lg bg-background/50">
          <AlertTriangle className={`h-4 w-4 ${priorityStyle.icon}`} />
          <span className="text-sm text-foreground">
            {getImpactMessage(action)}
          </span>
        </div>
        
        {/* Bottom: Time + Action */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <Clock className="w-3.5 h-3.5" />
            {action.hoursSinceDetection < 1 
              ? 'Detected < 1 hour ago' 
              : action.hoursSinceDetection < 24
              ? `Detected ${Math.round(action.hoursSinceDetection)}h ago`
              : `Detected ${Math.floor(action.hoursSinceDetection / 24)}d ago`
            }
          </div>
          
          {action.actionType === 'retrain' ? (
            <button
              onClick={(e) => {
                e.stopPropagation();
                onClick();
              }}
              className="flex items-center gap-2 px-4 py-2 bg-red-500 text-primary-foreground text-sm font-medium rounded-lg hover:bg-red-600 transition-colors"
            >
              <Zap className="w-4 h-4" />
              {getActionText(action)}
            </button>
          ) : (
            <button
              onClick={handleInvestigate}
              className="flex items-center gap-2 px-4 py-2 border border-border text-sm font-medium rounded-lg hover:bg-muted transition-colors"
            >
              {getActionText(action)}
              <ChevronRight className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </button>
  );
}