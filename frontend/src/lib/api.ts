/**
 * Backend API Client for ML Model Monitoring
 * Integrates frontend with FastAPI backend
 */

const API_BASE_URL = typeof window !== 'undefined'
  ? (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000')
  : 'http://localhost:8000';

// ========================
// Types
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
  // Hugging Face specific fields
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

export interface DriftReport {
  data_drift: number;
  prediction_drift: number;
  feature_drift: Record<string, number>;
  timestamp: string;
}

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
  drift_score: number | null;
  calculated_at: string | null;
}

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
  significance: any;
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
  feature_drift: Record<string, number>;
  stability: Record<string, { variance: number; unstable: boolean; runs_tracked: number }>;
  unstable_features: string[];
  most_drifted: string | null;
  avg_drift: number;
  drift_threshold: number;
  features_above_threshold: string[];
}

// ========================
// Advanced Types - Discriminated Unions for Type Safety
// ========================

/** Result type for handling success/error states */
export type Result<T, E = Error> = 
  | { success: true; data: T }
  | { success: false; error: E };

/** API Error with code for better error handling */
export interface APIError {
  code: string;
  message: string;
  details?: Record<string, unknown>;
  status_code: number;
}

/** Paginated response wrapper */
export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  page_size: number;
  has_more: boolean;
}

/** Model status for discriminated unions */
export type ModelStatus = 'loading' | 'active' | 'inactive' | 'error';

/** Alert severity levels */
export type AlertSeverity = 'info' | 'warning' | 'critical';

/** Alert status */
export type AlertStatus = 'firing' | 'resolved' | 'acknowledged';

/** Alert with discriminated union */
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
// Auth Token Management
// ========================

const TOKEN_KEY = 'auth_token';
const REFRESH_TOKEN_KEY = 'refresh_token';
const USER_KEY = 'user_info';

export function getAuthToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem(TOKEN_KEY);
}

export function setAuthToken(token: string): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(TOKEN_KEY, token);
}

export function getRefreshToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem(REFRESH_TOKEN_KEY);
}

export function setRefreshToken(token: string): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(REFRESH_TOKEN_KEY, token);
}

export function getStoredUser(): UserInfo | null {
  if (typeof window === 'undefined') return null;
  const userStr = localStorage.getItem(USER_KEY);
  if (!userStr) return null;
  try {
    return JSON.parse(userStr);
  } catch {
    return null;
  }
}

export function setStoredUser(user: UserInfo): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function clearAuth(): void {
  if (typeof window === 'undefined') return;
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(REFRESH_TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

// ========================
// API Client
// ========================

class APIClient {
  private baseURL: string;
  private token: string | null = null;

  constructor(baseURL: string = API_BASE_URL) {
    this.baseURL = baseURL;
    this.token = getAuthToken();
  }

  async get<T = any>(endpoint: string): Promise<T> {
    return this.request<T>(endpoint);
  }

  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const url = `${this.baseURL}${endpoint}`;
    
    const headers: HeadersInit = {
      'Content-Type': 'application/json',
      ...options.headers,
    };

    // Add auth token if available
    const token = this.token || getAuthToken();
    if (token) {
      (headers as Record<string, string>)['Authorization'] = `Bearer ${token}`;
    }

    const response = await fetch(url, {
      ...options,
      headers,
    }).catch((networkError) => {
      // Provide more helpful error message for network failures
      throw new Error(
        `Failed to connect to API. Please check that the backend server is running. ` +
        `(Network error: ${networkError.message})`
      );
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ detail: 'Request failed' }));
      throw new Error(error.detail || `HTTP ${response.status}`);
    }

    return response.json();
  }

  // ========================
  // Authentication
  // ========================

  async login(username: string, password: string): Promise<TokenResponse> {
    const response = await this.request<TokenResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    });
    
    this.token = response.access_token;
    setAuthToken(response.access_token);
    setRefreshToken(response.refresh_token);
    
    return response;
  }

  async refreshToken(refreshToken?: string): Promise<TokenResponse> {
    const token = refreshToken || getRefreshToken();
    if (!token) {
      throw new Error('No refresh token available');
    }

    const response = await this.request<TokenResponse>('/auth/refresh', {
      method: 'POST',
      body: JSON.stringify(token),
    });

    this.token = response.access_token;
    setAuthToken(response.access_token);
    setRefreshToken(response.refresh_token);

    return response;
  }

  async getCurrentUser(): Promise<UserInfo> {
    return this.request<UserInfo>('/auth/me');
  }

  // ========================
  // API Keys
  // ========================

  async createAPIKey(name: string, expiresInDays?: number): Promise<APIKeyResponse> {
    return this.request<APIKeyResponse>('/auth/api-keys', {
      method: 'POST',
      body: JSON.stringify({ name, expires_in_days: expiresInDays }),
    });
  }

  async listAPIKeys(): Promise<APIKeyResponse[]> {
    return this.request<APIKeyResponse[]>('/auth/api-keys');
  }

  async revokeAPIKey(keyId: string): Promise<void> {
    await this.request(`/auth/api-keys/${keyId}`, {
      method: 'DELETE',
    });
  }

  // ========================
  // Health & Model Info
  // ========================

  async getHealth(): Promise<HealthResponse> {
    return this.request<HealthResponse>('/health');
  }

  async getModelInfo(): Promise<ModelInfoResponse> {
    return this.request<ModelInfoResponse>('/model/info');
  }

  // ========================
  // Predictions
  // ========================

  async predict(features: number[], modelId?: string): Promise<PredictionResponse> {
    return this.request<PredictionResponse>('/predict', {
      method: 'POST',
      body: JSON.stringify({ features, model_id: modelId }),
    });
  }

  async submitFeedback(requestId: string, actual: number, comment?: string): Promise<void> {
    await this.request('/feedback', {
      method: 'POST',
      body: JSON.stringify({ request_id: requestId, actual, comment }),
    });
  }

  // ========================
  // Metrics (from Prometheus)
  // ========================

  async getMetrics(): Promise<string> {
    const response = await fetch(`${this.baseURL}/metrics`);
    return response.text();
  }

  // ========================
  // Slice/Fairness Metrics
  // ========================

  async getSliceMetrics(modelVersion?: string, sliceName?: string): Promise<SliceMetricResponse[]> {
    const params = new URLSearchParams();
    if (modelVersion) params.append('model_version', modelVersion);
    if (sliceName) params.append('slice_name', sliceName);
    
    const queryString = params.toString();
    const url = queryString ? `/metrics/slices?${queryString}` : '/metrics/slices';
    
    return this.request<SliceMetricResponse[]>(url);
  }

  // ========================
  // Model Management
  // ========================

  async registerModel(model: ModelRegisterRequest): Promise<ModelRegisterResponse> {
    return this.request<ModelRegisterResponse>('/model/register', {
      method: 'POST',
      body: JSON.stringify(model),
    });
  }

  async listModels(): Promise<ModelListResponse> {
    return this.request<ModelListResponse>('/model/list');
  }

  async getModelDetails(modelId: string): Promise<ModelRegisterResponse> {
    return this.request<ModelRegisterResponse>(`/model/${modelId}`);
  }

  async deleteModel(modelId: string): Promise<void> {
    await this.request(`/model/${modelId}`, {
      method: 'DELETE',
    });
  }

  // ========================
  // Alerts
  // ========================

  async getAlerts(filters?: { status?: string; severity?: string; limit?: number }): Promise<AlertResponse[]> {
    const params = new URLSearchParams();
    if (filters?.status) params.append('status_filter', filters.status);
    if (filters?.severity) params.append('severity', filters.severity);
    if (filters?.limit) params.append('limit', String(filters.limit));
    
    const queryString = params.toString();
    const url = queryString ? `/alerts?${queryString}` : '/alerts';
    
    return this.request<AlertResponse[]>(url);
  }

  async acknowledgeAlert(alertId: number): Promise<AlertResponse> {
    return this.request<AlertResponse>(`/alerts/${alertId}/acknowledge`, {
      method: 'PUT',
    });
  }

  async resolveAlert(alertId: number): Promise<AlertResponse> {
    return this.request<AlertResponse>(`/alerts/${alertId}/resolve`, {
      method: 'PUT',
    });
  }

  // ========================
  // Alert Rules
  // ========================

  async getAlertRules(): Promise<AlertRuleResponse[]> {
    return this.request<AlertRuleResponse[]>('/alerts/rules');
  }

  async createAlertRule(rule: AlertRuleCreateRequest): Promise<AlertRuleResponse> {
    return this.request<AlertRuleResponse>('/alerts/rules', {
      method: 'POST',
      body: JSON.stringify(rule),
    });
  }

  async deleteAlertRule(ruleId: number): Promise<void> {
    await this.request(`/alerts/rules/${ruleId}`, {
      method: 'DELETE',
    });
  }

  // ========================
  // Custom Metrics
  // ========================

  async getCustomMetrics(): Promise<CustomMetricResponse[]> {
    return this.request<CustomMetricResponse[]>('/metrics/custom');
  }

  async createCustomMetric(metric: CustomMetricCreateRequest): Promise<CustomMetricResponse> {
    return this.request<CustomMetricResponse>('/metrics/custom', {
      method: 'POST',
      body: JSON.stringify(metric),
    });
  }

  async deleteCustomMetric(name: string): Promise<void> {
    await this.request(`/metrics/custom/${encodeURIComponent(name)}`, {
      method: 'DELETE',
    });
  }

  async evaluateCustomMetrics(): Promise<CustomMetricEvaluation[]> {
    return this.request<CustomMetricEvaluation[]>('/metrics/custom/evaluate');
  }

  // ========================
  // A/B Testing
  // ========================

  async getABExperiments(): Promise<ABExperimentResponse[]> {
    return this.request<ABExperimentResponse[]>('/ab/experiments');
  }

  async createABExperiment(experiment: ABExperimentCreateRequest): Promise<ABExperimentResponse> {
    return this.request<ABExperimentResponse>('/ab/experiments', {
      method: 'POST',
      body: JSON.stringify(experiment),
    });
  }

  async recordABPrediction(experimentId: number, data: { model_version: string; prediction: number; actual?: number }): Promise<void> {
    await this.request(`/ab/experiments/${experimentId}/record`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async getABResults(experimentId: number): Promise<ABResultsResponse> {
    return this.request<ABResultsResponse>(`/ab/experiments/${experimentId}/results`);
  }

  async updateABStatus(experimentId: number, status: string): Promise<void> {
    await this.request(`/ab/experiments/${experimentId}/status?status=${status}`, {
      method: 'PUT',
    });
  }

  // ========================
  // Prediction Distribution
  // ========================

  async getPredictionDistribution(): Promise<PredictionDistributionResponse> {
    return this.request<PredictionDistributionResponse>('/metrics/prediction-distribution');
  }

  // ========================
  // Feature Intelligence
  // ========================

  async getFeatureAttribution(): Promise<FeatureAttributionResponse> {
    return this.request<FeatureAttributionResponse>('/metrics/feature-attribution');
  }

  async getUnstableFeatures(): Promise<{ unstable_features: Array<{ feature: string; variance: number; mean_drift: number; latest_drift: number }>; total_features_tracked: number }> {
    return this.request('/metrics/unstable-features');
  }
}

// Export singleton instance
export const api = new APIClient();

// Export default for convenience
export default api;
