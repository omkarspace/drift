/**
 * Shared API types for the ML Model Monitoring frontend.
 * All request/response interfaces live here to avoid duplication.
 */

// ========================
// Auth
// ========================

export interface LoginRequest {
  username: string;
  password: string;
}

export interface TokenResponse {
  access_token: string;
  refresh_token: string;
  token_type: string;
  expires_in: number;
}

export interface UserInfo {
  user_id: string;
  username: string;
  email?: string;
  is_active: boolean;
  created_at: string;
}

export interface APIKeyResponse {
  id: string;
  name: string;
  key_prefix: string;
  created_at: string;
  expires_at?: string;
  last_used_at?: string;
}

export interface APIKeyCreateRequest {
  name: string;
  expires_in_days?: number;
}

// ========================
// Health & Model
// ========================

export interface HealthResponse {
  status: string;
  version: string;
  timestamp: string;
  services: {
    database: string;
    cache: string;
    model: string;
  };
}

export interface ModelInfoResponse {
  name: string;
  version: string;
  description: string;
  input_features: string[];
  output_classes: string[];
  metrics: {
    accuracy?: number;
    precision?: number;
    recall?: number;
    f1?: number;
  };
}

export interface ModelRegisterRequest {
  name: string;
  version: string;
  model_type: string;
  framework: string;
  description?: string;
  features: Array<{ name: string; description: string }>;
  classes?: string[];
  metrics?: Record<string, number>;
  hf_repo_id?: string;
  hf_token?: string;
}

export interface ModelRegisterResponse {
  model_id: string;
  name: string;
  version: string;
  status: string;
  message: string;
}

export interface ModelListResponse {
  models: Array<{
    model_id: string;
    name: string;
    version: string;
    model_type: string;
    framework: string;
    description: string;
    features: Array<{ name: string; description: string }>;
    classes: string[];
    metrics: Record<string, number>;
    registered_at: string;
    status: string;
    predictions_count: number;
  }>;
  total: number;
}

// ========================
// Predictions
// ========================

export interface PredictionRequest {
  features: number[];
  model_id?: string;
}

export interface PredictionResponse {
  prediction: number;
  prediction_class: string;
  probabilities: number[];
  model_version: string;
  request_id: string;
  timestamp: string;
}

export interface FeedbackRequest {
  request_id: string;
  actual: number;
  comment?: string;
}

export interface ReflectionReport {
  mirror_differential: number;
  prediction_reflection: number;
  feature_reflection: Record<string, number>;
  timestamp: string;
}

// ========================
// Metrics
// ========================

export interface SliceMetricResponse {
  slice_name: string;
  slice_value: string;
  model_version: string;
  sample_size: number;
  accuracy: number | null;
  precision: number | null;
  recall: number | null;
  f1: number | null;
  tpr: number | null;
  fpr: number | null;
  reflection_score: number | null;
  calculated_at: string | null;
}

export interface PredictionDistributionResponse {
  reference_distribution: Record<string, number>;
  current_distribution: Record<string, number>;
  reference_probabilities: Record<string, number>;
  current_probabilities: Record<string, number>;
  classes: string[];
  kl_divergence: number;
  entropy: number;
  class_imbalance_ratio: number;
  total_current: number;
  total_reference: number;
  imbalance_warning: boolean;
}

export interface FeatureAttributionResponse {
  feature_reflection: Record<string, number>;
  stability: Record<string, { variance: number; unstable: boolean; runs_tracked: number }>;
  unstable_features: string[];
  most_reflected: string | null;
  avg_reflection: number;
  reflection_threshold: number;
  features_above_threshold: string[];
}

// ========================
// Alerts
// ========================

export interface AlertResponse {
  id: number;
  alert_name: string;
  severity: string;
  message: string;
  metric_name: string | null;
  metric_value: number | null;
  threshold: number | null;
  status: string;
  fired_at: string;
  acknowledged_at: string | null;
  resolved_at: string | null;
  notified_channels: string | null;
}

export interface AlertCreateRequest {
  alert_name: string;
  severity: string;
  message: string;
  metric_name?: string;
  metric_value?: number;
  threshold?: number;
  notified_channels?: string;
}

export interface AlertRuleResponse {
  id: number;
  name: string;
  description: string | null;
  metric_name: string;
  condition: string;
  threshold: number;
  severity: string;
  channels: string | null;
  is_active: boolean;
  created_at: string;
}

export interface AlertRuleCreateRequest {
  name: string;
  description?: string;
  metric_name: string;
  condition: string;
  threshold: number;
  severity?: string;
  channels?: string;
}

// ========================
// Custom Metrics
// ========================

export interface CustomMetricResponse {
  name: string;
  query: string;
  threshold: number;
  direction: string;
  description: string | null;
  value: number | null;
  triggered: boolean | null;
}

export interface CustomMetricCreateRequest {
  name: string;
  query: string;
  threshold: number;
  direction?: string;
  description?: string;
}

export interface CustomMetricEvaluation {
  name: string;
  value: number;
  threshold: number;
  direction: string;
  triggered: boolean;
  query: string;
  description: string;
}

// ========================
// A/B Testing
// ========================

export interface ABExperimentResponse {
  id: number;
  name: string;
  model_a: string;
  model_b: string;
  traffic_split: number;
  status: string;
  created_at: string;
  total_predictions_a: number;
  total_predictions_b: number;
  accuracy_a: number | null;
  accuracy_b: number | null;
  p_value: number | null;
  winner: string | null;
  confidence: number | null;
}

export interface ABExperimentCreateRequest {
  name: string;
  model_a: string;
  model_b: string;
  traffic_split?: number;
}

export interface ABResultsResponse {
  experiment: { name: string; model_a: string; model_b: string; status: string };
  model_a: { total_predictions: number; with_feedback: number; accuracy: number | null };
  model_b: { total_predictions: number; with_feedback: number; accuracy: number | null };
  winner: string | null;
  significance: Record<string, unknown> | null;
}

// ========================
// Utility Types
// ========================

export type Result<T, E = Error> =
  | { success: true; data: T }
  | { success: false; error: E };

export interface APIError {
  code: string;
  message: string;
  details?: Record<string, unknown>;
  status_code: number;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  page_size: number;
  has_more: boolean;
}

export type ModelStatus = 'loading' | 'active' | 'inactive' | 'error';
export type AlertSeverity = 'info' | 'warning' | 'critical';
export type AlertStatus = 'firing' | 'resolved' | 'acknowledged';

export interface Alert {
  id: string;
  name: string;
  severity: AlertSeverity;
  status: AlertStatus;
  message: string;
  fired_at: string;
  resolved_at?: string;
}

// ========================
// Health Score & Recommendations (Task 4)
// ========================

export interface HealthScoreResponse {
  score: number;
  breakdown: {
    reflection_deduction: number;
    accuracy_deduction: number;
    alert_deduction: number;
    total_deductions: number;
  };
  trend: 'improving' | 'stable' | 'degrading';
  status: string;
  model_id: string;
  computed_at: string;
}

export interface RecommendationResponse {
  priority: 'critical' | 'high' | 'medium' | 'low';
  category: 'retrain' | 'investigate' | 'data_pipeline' | 'model_config' | 'monitor';
  title: string;
  description: string;
  evidence: Record<string, unknown>;
  action_items: string[];
  estimated_impact?: string;
  docs_link?: string;
}

// ========================
// LLM Monitoring (Task 7)
// ========================

export interface LLMLogRequest {
  model_id: string;
  provider: string;
  prompt: string;
  response: string;
  prompt_tokens: number;
  completion_tokens: number;
  latency_ms: number;
  cost_usd?: number;
  session_id?: string;
  metadata?: Record<string, unknown>;
  user_feedback?: 'thumbs_up' | 'thumbs_down';
  flagged?: boolean;
}

export interface LLMMetricsResponse {
  model_id: string;
  window: string;
  total_requests: number;
  total_cost_usd: number;
  avg_latency_ms: number;
  p95_latency_ms: number;
  avg_prompt_tokens: number;
  avg_completion_tokens: number;
  avg_fidelity_score?: number;
  distortions_count?: Record<string, number>;
  thumbs_up_rate?: number;
  flagged_rate?: number;
  cost_trend: string;
  latency_trend: string;
  quality_trend: string;
}

export interface LLMLogEntry {
  id: number;
  model_id: string;
  provider: string;
  prompt_hash?: string;
  response_hash?: string;
  prompt_tokens: number;
  completion_tokens: number;
  latency_ms: number;
  cost_usd?: number;
  session_id?: string;
  user_feedback?: string;
  flagged: boolean;
  metadata?: Record<string, any>;
  fidelity_score: number;
  distortions: string[];
  created_at: string;
}

// ========================
// Health View (Task 5)
// ========================

export interface PlatformHealthResponse {
  overall_status: 'good' | 'warning' | 'critical';
  models_count: number;
  active_alerts: number;
  uptime_today: number;
  last_updated: string;
}

export interface SimpleModelHealthResponse {
  model_id: string;
  model_name: string;
  health_score: number;
  status_message: string;
  status_color: 'green' | 'yellow' | 'orange' | 'red';
  trend: 'improving' | 'stable' | 'degrading';
  metrics: {
    accuracy: string;
    reflection: string;
    predictions_today: number;
  };
  recommendations_count: number;
}

export interface OnboardingStatusResponse {
  model_registered: boolean;
  reference_data_uploaded: boolean;
  first_prediction_received: boolean;
  first_monitoring_run_complete: boolean;
  onboarding_complete: boolean;
}

// ========================
// LLM Evaluation
// ========================

export interface EvalCase {
  input: string;
  output: string;
  expectedContext?: string[];
  groundTruth?: string;
}

export interface EvalRunRequest {
  suiteName: string;
  evaluators: string[];
  cases: EvalCase[];
  judgeModel?: string;
  judgeApiKey?: string;
  judgeBaseUrl?: string;
  threshold?: number;
}

export interface EvalDetail {
  score: number;
  label: string;
  explanation: string;
  passed: boolean;
}

export interface EvalCaseResult {
  exampleIndex: number;
  input: string;
  results: Record<string, EvalDetail>;
}

export interface EvalRunResponse {
  runId: string;
  suiteName: string;
  timestamp: string;
  totalExamples: number;
  results: EvalCaseResult[];
  summary: Record<string, number>;
}

export interface EvalMetricsResponse {
  evaluators: Array<{ name: string; description: string; threshold: number }>;
}

export interface DatasetResponse {
  id: string;
  name: string;
  description?: string;
  caseCount: number;
  createdAt: string;
}

// ========================
// What-If Sandbox
// ========================

export interface SandboxModel {
  id: string;
  name: string;
  last_baseline: string;
}

export interface SandboxModelsResponse {
  models: SandboxModel[];
}

export interface FeatureDriftMetric {
  expected_drift: number;
  mean_shift: number;
  severity: string;
  baseline_mean: number;
  proposed_mean: number;
  projection: string;
}

export interface SandboxAnalyzeResponse {
  will_trigger_drift: boolean;
  time_to_drift: string;
  severity: string;
  confidence: number;
  feature_analysis: Record<string, FeatureDriftMetric>;
  llm_analysis: string | null;
  recommendation: string;
}

// ========================
// Prompt Registry
// ========================

export interface PromptCreateRequest {
  name: string;
  template: string;
  description?: string;
  tags?: string[];
}

export interface PromptVersionResponse {
  version: number;
  template: string;
  commitMessage?: string;
  tags?: string[];
  createdAt: string;
  evalResults?: Record<string, unknown>;
}

export interface PromptResponse {
  id: string;
  name: string;
  description?: string;
  tags?: string[];
  currentVersion: number;
  versions: PromptVersionResponse[];
  createdAt: string;
  updatedAt: string;
}

export interface PromptSummaryResponse {
  id: string;
  name: string;
  description?: string;
  tags?: string[];
  currentVersion: number;
  versionCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface PromptDiffResponse {
  promptId: string;
  promptName: string;
  fromVersion: number;
  toVersion: number;
  fromTemplate: string;
  toTemplate: string;
  additions: string[];
  removals: string[];
}