"use client";

import { useState, useEffect } from "react";
import { Sparkles, RefreshCw, ChevronDown, ChevronUp } from "lucide-react";

interface AINarratorProps {
  metric: string;
  value: number;
  previousValue?: number;
  modelName?: string;
  domain?: string;
}

interface Insight {
  summary: string;
  rootCause: string;
  recommendation: string;
  dataPoints: string; // Concrete data reference
}

const generateInsight = (
  metric: string,
  value: number,
  previousValue?: number,
  modelName?: string,
  domain?: string
): Insight => {
  const change = previousValue ? ((value - previousValue) / previousValue) * 100 : 0;
  const isIncrease = change > 0;
  const absChange = Math.abs(change);
  
  // Domain-specific narratives with concrete dataPoints
  const narratives: Record<string, { summary: string; cause: string; recommendation: string; dataPoints: string }> = {
    fraud: {
      summary: isIncrease 
        ? `🚨 ${modelName || 'The model'} is detecting unusual transaction patterns.`
        : `✅ ${modelName || 'The model'} is seeing normal transaction patterns.`,
      cause: isIncrease 
        ? `This correlates with a spike in high-value transactions. The model is seeing "Black Friday" style behavior on a random ${getDayName()}.`
        : `Transaction distributions are within normal variance bounds.`,
      recommendation: isIncrease && absChange > 10
        ? `Retrain on the last 4-hour window to capture this new spending pattern.`
        : `Continue monitoring. No immediate action required.`,
      dataPoints: '12,421 recent predictions analyzed'
    },
    churn: {
      summary: isIncrease && change > 5
        ? `📉 ${modelName || 'Churn predictions'} are trending upward — more users at risk.`
        : `📊 Churn indicators are stable for ${modelName || 'the model'}.`,
      cause: isIncrease
        ? `This likely follows the competitor launch last week. Support tickets increased 2.3x while logins dropped.`
        : `User engagement metrics are consistent with historical baseline.`,
      recommendation: isIncrease && absChange > 5
        ? `Consider quick-win retention campaign for high-risk segment.`
        : `No action needed. Continue tracking.`,
      dataPoints: '8,942 user sessions analyzed'
    },
    llm: {
      summary: isIncrease
        ? `🧠 ${modelName || 'LLM'} responses may be less reliable than usual.`
        : `🧠 ${modelName || 'Linguistic fidelity'} is stable.`,
      cause: isIncrease
        ? `The model is generating responses that don't match source material. This typically follows noisy fine-tuning.`
        : `Model outputs remain grounded in source material.`,
      recommendation: isIncrease
        ? `Rollback to previous checkpoint and validate on benchmark.`
        : `Continue monitoring. Good model health.`,
      dataPoints: '3,847 responses evaluated'
    },
    pricing: {
      summary: isIncrease
        ? `💰 ${modelName || 'Pricing predictions'} may be underestimating current rates.`
        : `✅ ${modelName || 'Pricing model'} is accurately predicting current market rates.`,
      cause: isIncrease
        ? `Ground truth prices shifted due to recent inflation adjustment. The model knows the relationship — but the baseline changed.`
        : `Feature-target relationships remain strong.`,
      recommendation: isIncrease
        ? `Calibrate model with new price baseline. Quick retrain recommended.`
        : `No action needed.`,
      dataPoints: '24,112 price points analyzed'
    },
    inventory: {
      summary: isIncrease
        ? `📦 ${modelName || 'Forecast'} predictions may be less reliable.`
        : `✅ ${modelName || 'Forecast'} accuracy is strong.`,
      cause: isIncrease
        ? `Upstream data is stale — predictions are based on data that's 30+ minutes old. The model is fine, but the input isn't.`
        : `Real-time data flow is healthy.`,
      recommendation: isIncrease
        ? `Fix the upstream data pipeline first. Model retraining won't help.`
        : `Continue monitoring.`,
      dataPoints: 'Last 2,341 predictions evaluated'
    }
  };
  
  // Fallback for unknown domains
  const defaultNarrative = {
    summary: isIncrease 
      ? `📊 ${metric} changed significantly.`
      : `📊 ${metric} is within normal range.`,
    cause: `This metric tracks ${metric.replace(/_/g, ' ')} for ${modelName || 'your model'}.`,
    recommendation: absChange > 10 ? 'Investigate underlying data distributions.' : 'Continue monitoring.',
    dataPoints: 'Recent predictions analyzed'
  };
  
  const narrative = domain ? narratives[domain] || defaultNarrative : defaultNarrative;
  
  return {
    summary: narrative.summary,
    rootCause: narrative.cause,
    recommendation: narrative.recommendation,
    dataPoints: narrative.dataPoints
  };
};

function getDayName(): string {
  const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  return days[new Date().getDay()];
}

export function AINarrator({ metric, value, previousValue, modelName, domain }: AINarratorProps) {
  const [insight, setInsight] = useState<Insight | null>(null);
  const [isExpanded, setIsExpanded] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  
  useEffect(() => {
    // Simulate AI generating insight
    setIsGenerating(true);
    const timer = setTimeout(() => {
      setInsight(generateInsight(metric, value, previousValue, modelName, domain));
      setIsGenerating(false);
    }, 500);
    
    return () => clearTimeout(timer);
  }, [metric, value, previousValue, modelName, domain]);
  
  if (isGenerating || !insight) {
    return (
      <div className="rounded-lg border border-border bg-muted/30 p-4 animate-pulse">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-muted-foreground" />
          <span className="text-sm font-medium">Generating insight...</span>
        </div>
      </div>
    );
  }
  
  return (
    <div className="rounded-lg border border-border/50 bg-card/50 overflow-hidden">
      {/* Collapsed view - always visible */}
      <div 
        className="p-4 cursor-pointer hover:bg-muted/30 transition-colors"
        onClick={() => setIsExpanded(!isExpanded)}
      >
        <div className="flex items-start gap-3">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-muted">
            <Sparkles className="h-4 w-4 text-muted-foreground" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <span className="text-sm font-semibold">The TL;DR</span>
              {insight.dataPoints && (
                <span className="text-[10px] text-muted-foreground bg-muted px-1.5 py-0.5 rounded">
                  Based on {insight.dataPoints}
                </span>
              )}
            </div>
            <p className="text-sm text-foreground leading-relaxed">
              {insight.summary}
            </p>
          </div>
          <div className="text-muted-foreground">
            {isExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </div>
        </div>
      </div>
      
      {/* Expanded view */}
      {isExpanded && (
        <div className="border-t border-border/50 p-4 space-y-4 bg-muted/20">
          {/* Root Cause */}
          <div>
            <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1">
              Root Cause
            </h4>
            <p className="text-sm text-foreground leading-relaxed">
              {insight.rootCause}
            </p>
          </div>
          
          {/* Recommendation */}
          <div>
            <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1">
              Recommendation
            </h4>
            <p className="text-sm text-muted-foreground leading-relaxed">
              {insight.recommendation}
            </p>
          </div>
          
          {/* Actions */}
          <div className="flex gap-2 pt-2">
            <button className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-primary text-primary-foreground rounded-lg hover:opacity-90 transition-opacity">
              Take Action
            </button>
            <button className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-border rounded-lg hover:bg-muted transition-colors">
              <RefreshCw className="h-3.5 w-3.5" />
              Regenerate
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// Simplified version for metric cards
export function MetricNarrator({ metric, value, change, domain }: { metric: string; value: number; change?: number; domain?: string }) {
  const [isHovered, setIsHovered] = useState(false);
  
  if (!change || Math.abs(change) < 5) return null;
  
  const isNegative = change < 0;
  const absChange = Math.abs(change);
  
  const quickInsights: Record<string, string> = {
    fraud: isNegative 
      ? "More high-value transactions detected" 
      : "Normal transaction patterns",
    churn: isNegative 
      ? "User engagement dropped significantly" 
      : "Churn indicators stabilizing",
    llm: isNegative 
      ? "Hallucination rate increased" 
      : "Response quality improved",
    pricing: isNegative 
      ? "Model underpricing due to inflation" 
      : "Predictions aligned with market"
  };
  
  return (
    <div 
      className="relative"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {isHovered && (
        <div className="absolute bottom-full left-0 mb-2 w-64 p-3 rounded-lg border border-border bg-card shadow-lg z-10">
          <div className="flex items-center gap-2 mb-1">
            <Sparkles className="h-3.5 w-3.5 text-muted-foreground" />
            <span className="text-xs font-medium">AI Insight</span>
          </div>
          <p className="text-xs text-muted-foreground">
            {quickInsights[domain || ''] || `${metric} changed by ${absChange.toFixed(1)}%`}
          </p>
        </div>
      )}
      <Sparkles className={`h-3.5 w-3.5 ${isNegative ? 'text-muted-foreground' : 'text-foreground'}`} />
    </div>
  );
}