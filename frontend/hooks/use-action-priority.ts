"use client";

import { useMemo } from "react";
import { Action, ActionPriority } from "@/features/actions/types";
const mockActions: Action[] = [];

interface PriorityWeights {
  severity: number;
  businessImpact: number;
  urgency: number;
}

const DEFAULT_WEIGHTS: PriorityWeights = {
  severity: 0.4,
  businessImpact: 0.3,
  urgency: 0.3,
};

function calculatePriorityScore(
  action: Action,
  weights: PriorityWeights = DEFAULT_WEIGHTS
): number {
  // Severity: Based on drift percentage (0-30% maps to 0-100)
  const severity = Math.min((action.driftPercent / 30) * 100, 100);
  
  // Urgency: Based on time since detection
  let urgency: number;
  if (action.hoursSinceDetection < 1) {
    urgency = 100;
  } else if (action.hoursSinceDetection < 4) {
    urgency = 70;
  } else if (action.hoursSinceDetection < 12) {
    urgency = 50;
  } else if (action.hoursSinceDetection < 24) {
    urgency = 30;
  } else {
    urgency = 10;
  }
  
  // Business Impact: Based on model priority and domain
  let impact: number;
  switch (action.modelPriority) {
    case "production":
      impact = 100;
      break;
    case "staging":
      impact = 50;
      break;
    case "dev":
      impact = 10;
      break;
    default:
      impact = 50;
  }
  
  // Boost for high-stakes domains
  if (action.domain === "fraud") {
    impact = Math.min(impact + 20, 100);
  } else if (action.domain === "churn") {
    impact = Math.min(impact + 10, 100);
  }
  
  return Math.round(
    severity * weights.severity +
    urgency * weights.urgency +
    impact * weights.businessImpact
  );
}

function assignPriorityLevel(score: number): ActionPriority {
  if (score >= 80) return "high";
  if (score >= 50) return "medium";
  if (score >= 20) return "low";
  return "info";
}

export function useActionPriority(actions: Action[] = mockActions) {
  const prioritizedActions = useMemo(() => {
    return actions
      .map((action) => ({
        ...action,
        priorityScore: calculatePriorityScore(action),
        priority: assignPriorityLevel(calculatePriorityScore(action)),
      }))
      .sort((a, b) => b.priorityScore - a.priorityScore);
  }, [actions]);
  
  const highPriorityActions = useMemo(
    () => prioritizedActions.filter((a) => a.priority === "high"),
    [prioritizedActions]
  );
  
  const mediumPriorityActions = useMemo(
    () => prioritizedActions.filter((a) => a.priority === "medium"),
    [prioritizedActions]
  );
  
  const lowPriorityActions = useMemo(
    () => prioritizedActions.filter((a) => a.priority === "low"),
    [prioritizedActions]
  );
  
  const totalCount = prioritizedActions.length;
  const requiresAttentionCount = highPriorityActions.length + mediumPriorityActions.length;
  
  return {
    actions: prioritizedActions,
    highPriority: highPriorityActions,
    mediumPriority: mediumPriorityActions,
    lowPriority: lowPriorityActions,
    totalCount,
    requiresAttentionCount,
  };
}

export type { PriorityWeights };