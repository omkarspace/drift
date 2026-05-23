export type ActionPriority = 'high' | 'medium' | 'low' | 'info';
export type ActionStatus = 'pending' | 'running' | 'completed' | 'failed';

export interface Action {
  id: string;
  modelId: string;
  modelName: string;
  modelType: 'classification' | 'regression' | 'forecast' | 'generative';
  modelPriority: 'production' | 'staging' | 'dev';
  domain: 'fraud' | 'churn' | 'llm' | 'pricing' | 'inventory' | 'analytics';
  
  // Drift metrics
  driftPercent: number;
  driftMetric: string; // What metric drifted (e.g., "transaction_amount")
  driftDirection: 'increase' | 'decrease';
  
  // Context
  why: string;
  whyDetailed: string;
  hoursSinceDetection: number;
  
  // Actions available
  suggestedAction: string;
  actionType: 'retrain' | 'rollback' | 'retune' | 'investigate' | 'dismiss';
  dryRunSupported: boolean;
  
  // Status
  status: ActionStatus;
  priority: ActionPriority;
  priorityScore: number;
}

export const mockActions: Action[] = [
  {
    id: 'action-1',
    modelId: 'sentinel-fraud',
    modelName: 'Sentinel Fraud',
    modelType: 'classification',
    modelPriority: 'production',
    domain: 'fraud',
    
    driftPercent: 12.4,
    driftMetric: 'transaction_amount',
    driftDirection: 'increase',
    
    why: "Sudden spike in 'transaction_amount' variance and 'international_flag' frequency. The model is seeing 'Black Friday' style behavior on a random Tuesday.",
    whyDetailed: "Analysis of the last 4 hours shows a 340% increase in high-value international transactions. This correlates with a marketing campaign launch that the model was not trained on. The distribution shift has pushed the Mirror Differential outside acceptable bounds.",
    
    hoursSinceDetection: 2.5,
    
    suggestedAction: "Retrain on the last 4-hour data slice to capture this new spending pattern",
    actionType: 'retrain',
    dryRunSupported: true,
    
    status: 'pending',
    priority: 'high',
    priorityScore: 92,
  },
  {
    id: 'action-2',
    modelId: 'nexus-churn',
    modelName: 'Nexus Churn',
    modelType: 'classification',
    modelPriority: 'production',
    domain: 'churn',
    
    driftPercent: 8.2,
    driftMetric: 'customer_behavior',
    driftDirection: 'decrease',
    
    why: "Change in user behavior post-competitor launch. Feature 'support_tickets' increased 2.3x while 'login_frequency' dropped.",
    whyDetailed: "A major competitor launched a new pricing tier last week. The model is detecting a shift in customer behavior patterns - users who typically engage 5x weekly have dropped to 2x. This is a classic concept drift scenario where the underlying relationship between features and the target has changed.",
    
    hoursSinceDetection: 18,
    
    suggestedAction: "Retrain on last 7 days with updated labels reflecting competitor impact",
    actionType: 'retrain',
    dryRunSupported: true,
    
    status: 'pending',
    priority: 'medium',
    priorityScore: 68,
  },
  {
    id: 'action-3',
    modelId: 'lumina-llm',
    modelName: 'Lumina LLM',
    modelType: 'generative',
    modelPriority: 'production',
    domain: 'llm',
    
    driftPercent: 5.8,
    driftMetric: 'hallucination_rate',
    driftDirection: 'increase',
    
    why: "Hallucination rate increased to 6.2% in support documentation responses. The model is generating confident but incorrect statements about return policies.",
    whyDetailed: "Recent fine-tuning on support tickets introduced noisy labels. The model now occasionally 'invents' return policy details that don't exist. This is a linguistic fidelity issue - the model's outputs are fluent but not grounded in the source material.",
    
    hoursSinceDetection: 6,
    
    suggestedAction: "Rollback to previous checkpoint and re-validate on RAG benchmark",
    actionType: 'rollback',
    dryRunSupported: false,
    
    status: 'pending',
    priority: 'medium',
    priorityScore: 61,
  },
  {
    id: 'action-4',
    modelId: 'apex-pricing',
    modelName: 'Apex Pricing',
    modelType: 'regression',
    modelPriority: 'staging',
    domain: 'pricing',
    
    driftPercent: 4.1,
    driftMetric: 'ground_truth_prices',
    driftDirection: 'increase',
    
    why: "Ground truth prices shifted due to inflation adjustment. The model is underpricing by an average of 3.2%.",
    whyDetailed: "Monthly inflation adjustment went into effect yesterday. The model's predictions are now systematically lower than actual prices. This is label drift - the relationship between features and target remains the same, but the baseline has shifted.",
    
    hoursSinceDetection: 36,
    
    suggestedAction: "Calibrate model with new price baseline and validate on holdout set",
    actionType: 'retune',
    dryRunSupported: true,
    
    status: 'pending',
    priority: 'low',
    priorityScore: 35,
  },
  {
    id: 'action-5',
    modelId: 'velocity-inventory',
    modelName: 'Velocity Inventory',
    modelType: 'forecast',
    modelPriority: 'production',
    domain: 'inventory',
    
    driftPercent: 2.1,
    driftMetric: 'forecast_accuracy',
    driftDirection: 'decrease',
    
    why: "Upstream pipeline delay causing stale data. Predictions are based on data that's 45 minutes old.",
    whyDetailed: "The ETL pipeline that feeds the model has experienced latency issues since the infrastructure migration. While the data is technically 'available', it's now 45 minutes old instead of real-time. This is a system fidelity issue - the model is fine, but the data feeding it is degraded.",
    
    hoursSinceDetection: 48,
    
    suggestedAction: "Investigate upstream pipeline latency and implement real-time streaming",
    actionType: 'investigate',
    dryRunSupported: false,
    
    status: 'pending',
    priority: 'low',
    priorityScore: 28,
  },
];

export const getPriorityLabel = (priority: ActionPriority): string => {
  switch (priority) {
    case 'high': return 'HIGH PRIORITY';
    case 'medium': return 'MEDIUM PRIORITY';
    case 'low': return 'LOW PRIORITY';
    case 'info': return 'INFO';
  }
};

export const getPriorityColor = (priority: ActionPriority): string => {
  switch (priority) {
    case 'high': return 'text-red-400 bg-red-400/10 border-red-400/20';
    case 'medium': return 'text-muted-foreground bg-muted-foreground/10 border-border';
    case 'low': return 'text-primary bg-primary/10 border-blue-400/20';
    case 'info': return 'text-muted-foreground bg-muted/50 border-muted';
  }
};

export const getDriftIcon = (domain: string): string => {
  switch (domain) {
    case 'fraud': return '🚨';
    case 'churn': return '📉';
    case 'llm': return '🧠';
    case 'pricing': return '💰';
    case 'inventory': return '📦';
    default: return '⚠️';
  }
};

export const copyAsSlack = (actions: Action[]): string => {
  const highPriority = actions.filter(a => a.priority === 'high');
  const mediumPriority = actions.filter(a => a.priority === 'medium');
  
  let text = `*📊 Darpan Action Queue*\n`;
  
  if (highPriority.length > 0) {
    text += `\n*🔴 High Priority (${highPriority.length})*\n`;
    highPriority.forEach(a => {
      text += `• *${a.modelName}*: ${a.driftPercent}% drift - ${a.why.split('.')[0]}\n`;
    });
  }
  
  if (mediumPriority.length > 0) {
    text += `\n*🟡 Medium Priority (${mediumPriority.length})*\n`;
    mediumPriority.forEach(a => {
      text += `• *${a.modelName}*: ${a.driftPercent}% drift\n`;
    });
  }
  
  return text;
};