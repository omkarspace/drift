"use client";

import { useState } from "react";
import { X, Zap, Clock, ArrowRight, Check, AlertTriangle, Loader2, Database, Cpu, Activity } from "lucide-react";
import { Action } from "@/features/actions/types";

interface ActionSidePanelProps {
  action: Action;
  onClose: () => void;
}

export function ActionSidePanel({ action, onClose }: ActionSidePanelProps) {
  const [dryRunEnabled, setDryRunEnabled] = useState(true);
  const [deployImmediate, setDeployImmediate] = useState(false);
  const [isExecuting, setIsExecuting] = useState(false);
  const [executionComplete, setExecutionComplete] = useState(false);
  
  const handleExecute = async () => {
    setIsExecuting(true);
    // Simulate execution
    await new Promise(resolve => setTimeout(resolve, 2000));
    setIsExecuting(false);
    setExecutionComplete(true);
  };
  
  const estimatedImprovement = (action.driftPercent * 0.8).toFixed(0);
  const datasetSize = action.modelPriority === 'production' ? '2.4M rows' : '450K rows';
  const eta = action.modelPriority === 'production' ? '~4 minutes' : '~2 minutes';
  
  return (
    <div className="fixed inset-y-0 right-0 w-[480px] bg-background border-l border-border shadow-2xl z-50 overflow-y-auto">
      {/* Header */}
      <div className="sticky top-0 bg-background border-b border-border p-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-red-500/10">
            <AlertTriangle className="h-5 w-5 text-red-400" />
          </div>
          <div>
            <h2 className="font-semibold">{action.modelName}</h2>
            <p className="text-xs text-muted-foreground">{action.driftPercent.toFixed(1)}% drift detected</p>
          </div>
        </div>
        <button
          onClick={onClose}
          className="p-2 hover:bg-muted rounded-lg transition-colors"
        >
          <X className="h-5 w-5 text-muted-foreground" />
        </button>
      </div>
      
      <div className="p-6 space-y-6">
        {/* Impact Projection */}
        <div className="rounded-xl border border-border bg-muted/30 p-4">
          <h3 className="text-sm font-semibold mb-4 flex items-center gap-2">
            <Activity className="h-4 w-4 text-muted-foreground" />
            Pre-Flight Checklist
          </h3>
          
          <div className="space-y-3">
            {/* Estimated Impact */}
            <div className="flex items-center justify-between p-3 bg-card rounded-lg border border-border/50">
              <div className="flex items-center gap-3">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-secondary">
                  <Zap className="h-4 w-4 text-foreground" />
                </div>
                <div>
                  <p className="text-sm font-medium">Impact Projection</p>
                  <p className="text-xs text-muted-foreground">Estimated accuracy improvement</p>
                </div>
              </div>
              <span className="text-lg font-bold text-foreground">+{estimatedImprovement}%</span>
            </div>
            
            {/* Dataset */}
            <div className="flex items-center justify-between p-3 bg-card rounded-lg border border-border/50">
              <div className="flex items-center gap-3">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10">
                  <Database className="h-4 w-4 text-primary" />
                </div>
                <div>
                  <p className="text-sm font-medium">Training Dataset</p>
                  <p className="text-xs text-muted-foreground">Last 4 hours of data</p>
                </div>
              </div>
              <span className="text-sm font-medium">{datasetSize}</span>
            </div>
            
            {/* ETA */}
            <div className="flex items-center justify-between p-3 bg-card rounded-lg border border-border/50">
              <div className="flex items-center gap-3">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-secondary">
                  <Clock className="h-4 w-4 text-muted-foreground" />
                </div>
                <div>
                  <p className="text-sm font-medium">Estimated Time</p>
                  <p className="text-xs text-muted-foreground">Time to complete retraining</p>
                </div>
              </div>
              <span className="text-sm font-medium">{eta}</span>
            </div>
          </div>
        </div>
        
        {/* Options */}
        <div className="space-y-3">
          <label className="flex items-center gap-3 p-3 rounded-lg border border-border/50 bg-card hover:bg-muted/50 cursor-pointer transition-colors">
            <input
              type="checkbox"
              checked={dryRunEnabled}
              onChange={(e) => setDryRunEnabled(e.target.checked)}
              className="h-4 w-4 rounded border-border text-primary focus:ring-primary"
            />
            <div>
              <p className="text-sm font-medium">Dry Run First (Recommended)</p>
              <p className="text-xs text-muted-foreground">Validate on holdout set before production</p>
            </div>
            {dryRunEnabled && <Check className="h-4 w-4 text-foreground ml-auto" />}
          </label>
          
          <label className="flex items-center gap-3 p-3 rounded-lg border border-border/50 bg-card hover:bg-muted/50 cursor-pointer transition-colors">
            <input
              type="checkbox"
              checked={deployImmediate}
              onChange={(e) => setDeployImmediate(e.target.checked)}
              disabled={dryRunEnabled}
              className="h-4 w-4 rounded border-border text-primary focus:ring-primary disabled:opacity-50"
            />
            <div className={dryRunEnabled ? 'opacity-50' : ''}>
              <p className="text-sm font-medium">Deploy Immediately</p>
              <p className="text-xs text-muted-foreground">Replace production model upon completion</p>
            </div>
          </label>
        </div>
        
        {/* The Why Detailed */}
        <div className="rounded-xl border border-border p-4">
          <h3 className="text-sm font-semibold mb-2">Root Cause Analysis</h3>
          <p className="text-sm text-muted-foreground leading-relaxed">
            {action.whyDetailed}
          </p>
        </div>
        
        {/* Action Buttons */}
        <div className="flex gap-3">
          <button
            onClick={onClose}
            className="flex-1 py-3 px-4 border border-border rounded-lg text-sm font-medium hover:bg-muted transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleExecute}
            disabled={isExecuting || executionComplete}
            className="flex-1 flex items-center justify-center gap-2 py-3 px-4 bg-primary text-primary-foreground rounded-lg text-sm font-medium hover:opacity-90 transition-opacity disabled:opacity-50"
          >
            {isExecuting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Executing...
              </>
            ) : executionComplete ? (
              <>
                <Check className="h-4 w-4" />
                Completed
              </>
            ) : (
              <>
                {dryRunEnabled ? 'Start Dry Run' : 'Execute Retrain'}
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </button>
        </div>
        
        {executionComplete && (
          <div className="rounded-lg bg-secondary border border-border p-4">
            <div className="flex items-center gap-2 text-foreground mb-2">
              <Check className="h-4 w-4" />
              <span className="text-sm font-medium">Success!</span>
            </div>
            <p className="text-xs text-muted-foreground">
              The model has been retrained and is ready for deployment. 
              Review the results in the Performance tab.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}