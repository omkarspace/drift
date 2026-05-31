"use client";

import { useState } from "react";
import { AlertCircle, AlertTriangle, Info, Copy } from "lucide-react";
import { useActionPriority } from "@/hooks/use-action-priority";
import { mockActions, copyAsSlack, Action, getPriorityLabel, getPriorityColor, getDriftIcon } from "@/lib/mock-action-data";
import { ActionItem } from "./ActionItem";
import { ActionSidePanel } from "./ActionSidePanel";

export function ActionQueue() {
  const { highPriority, mediumPriority, lowPriority, requiresAttentionCount, actions } = useActionPriority();
  const [selectedAction, setSelectedAction] = useState<Action | null>(null);
  const [showSidePanel, setShowSidePanel] = useState(false);
  
  const handleActionClick = (action: Action) => {
    setSelectedAction(action);
    setShowSidePanel(true);
  };
  
  const handleClosePanel = () => {
    setShowSidePanel(false);
    setSelectedAction(null);
  };
  
  const handleCopyToClipboard = () => {
    const slackText = copyAsSlack(actions);
    navigator.clipboard.writeText(slackText);
  };
  
  if (requiresAttentionCount === 0) {
    return (
      <div className="rounded-xl border border-border bg-primary/5 p-8 text-center">
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-secondary">
          <svg className="h-8 w-8 text-foreground" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
          </svg>
        </div>
        <h3 className="text-xl font-bold text-foreground mb-2">All systems healthy</h3>
        <p className="text-muted-foreground max-w-md mx-auto">
          Your ML models are performing within normal parameters. No immediate actions needed &mdash; we&rsquo;ll alert you if anything changes.
        </p>
      </div>
    );
  }
  
  return (
    <div className="relative">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <div className={`
            px-3 py-1 rounded-full text-xs font-semibold
            ${requiresAttentionCount > 0 ? 'bg-red-500/10 text-red-400 border border-red-500/20' : 'bg-muted text-muted-foreground'}
          `}>
            🔴 ACTION QUEUE ({requiresAttentionCount} requiring attention)
          </div>
        </div>
        <button
          onClick={handleCopyToClipboard}
          className="flex items-center gap-2 px-3 py-1.5 text-xs text-muted-foreground hover:text-foreground hover:bg-muted rounded-lg transition-colors"
        >
          <Copy className="w-3.5 h-3.5" />
          Copy for Slack
        </button>
      </div>
      
      {/* Action Items */}
      <div className="space-y-3">
        {/* High Priority */}
        {highPriority.map((action) => (
          <ActionItem
            key={action.id}
            action={action}
            onClick={() => handleActionClick(action)}
          />
        ))}
        
        {/* Medium Priority */}
        {mediumPriority.map((action) => (
          <ActionItem
            key={action.id}
            action={action}
            onClick={() => handleActionClick(action)}
          />
        ))}
        
        {/* Low Priority */}
        {lowPriority.length > 0 && (
          <details className="group">
            <summary className="cursor-pointer list-none flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground py-2">
              <span className="transition-transform group-open:rotate-90">▶</span>
              Show {lowPriority.length} lower priority items
            </summary>
            <div className="space-y-3 mt-3">
              {lowPriority.map((action) => (
                <ActionItem
                  key={action.id}
                  action={action}
                  onClick={() => handleActionClick(action)}
                />
              ))}
            </div>
          </details>
        )}
      </div>
      
      {/* Side Panel */}
      {showSidePanel && selectedAction && (
        <ActionSidePanel
          action={selectedAction}
          onClose={handleClosePanel}
        />
      )}
    </div>
  );
}