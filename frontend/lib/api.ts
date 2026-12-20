/**
 * Backend API Client for ML Model Monitoring
 * Integrates frontend with FastAPI backend
 *
 * Types are imported from @/types/api to avoid duplication.
 */

import type {
  LoginRequest,
  TokenResponse,
  UserInfo,
  APIKeyResponse,
  HealthResponse,
  ModelInfoResponse,
  ModelRegisterRequest,
  ModelRegisterResponse,
  ModelListResponse,
  PredictionResponse,
  SliceMetricResponse,
  AlertResponse,
  AlertRuleResponse,
  AlertRuleCreateRequest,
  CustomMetricResponse,
  CustomMetricCreateRequest,
  CustomMetricEvaluation,
  ABExperimentResponse,
  ABExperimentCreateRequest,
  ABResultsResponse,
  PredictionDistributionResponse,
  FeatureAttributionResponse,
  HealthScoreResponse,
  RecommendationResponse,
  LLMMetricsResponse,
  LLMLogRequest,
  PlatformHealthResponse,
  SimpleModelHealthResponse,
  OnboardingStatusResponse,
  SandboxAnalyzeResponse,
  SandboxModelsResponse,
  EvalRunRequest,
  EvalRunResponse,
  EvalMetricsResponse,
  DatasetResponse,
  PromptCreateRequest,
  PromptResponse,
  PromptSummaryResponse,
  PromptVersionResponse,
  PromptDiffResponse,
} from '@/types/api';

export type {
  LoginRequest,
  TokenResponse,
  UserInfo,
  APIKeyResponse,
  HealthResponse,
  ModelInfoResponse,
  ModelRegisterRequest,
  ModelRegisterResponse,
  ModelListResponse,
  PredictionResponse,
  SliceMetricResponse,
  AlertResponse,
  AlertRuleResponse,
  AlertRuleCreateRequest,
  CustomMetricResponse,
  CustomMetricCreateRequest,
  CustomMetricEvaluation,
  ABExperimentResponse,
  ABExperimentCreateRequest,
  ABResultsResponse,
  PredictionDistributionResponse,
  FeatureAttributionResponse,
  HealthScoreResponse,
  RecommendationResponse,
  LLMMetricsResponse,
  LLMLogRequest,
  PlatformHealthResponse,
  SimpleModelHealthResponse,
  OnboardingStatusResponse,
  SandboxAnalyzeResponse,
  SandboxModelsResponse,
  EvalRunRequest,
  EvalRunResponse,
  EvalMetricsResponse,
  DatasetResponse,
  PromptCreateRequest,
  PromptResponse,
  PromptSummaryResponse,
  PromptVersionResponse,
  PromptDiffResponse,
} from '@/types/api';
import { getCurrentWorkspace } from '@/lib/workspace';
import { env } from '@/lib/env';
import { useAuthStore } from '@/stores/auth-store';

const logger = {
  info: (...args: unknown[]) => console.info('[API]', ...args),
  warn: (...args: unknown[]) => console.warn('[API]', ...args),
  error: (...args: unknown[]) => console.error('[API]', ...args),
};

const API_BASE_URL = env.NEXT_PUBLIC_API_URL;

// ========================
// Auth Token Management (delegates to unified useAuthStore)
// ========================

const TOKEN_KEY = 'auth_token';
const REFRESH_TOKEN_KEY = 'refresh_token';
const USER_KEY = 'user_info';

export function getAuthToken(): string | null {
  if (typeof window === 'undefined') return null;
  return useAuthStore.getState().accessToken || localStorage.getItem(TOKEN_KEY);
}

export function setAuthToken(token: string): void {
  if (typeof window === 'undefined') return;
  useAuthStore.getState().setSession({ accessToken: token });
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

  async get<T = unknown>(endpoint: string): Promise<T> {
    return this.request<T>(endpoint);
  }

  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const url = `${this.baseURL}${endpoint}`;
    const start = Date.now();
    const method = (options as any).method ?? 'GET';
    
    const headers: HeadersInit = {
      'Content-Type': 'application/json',
      ...options.headers,
    };

    // Add auth token if available
    const token = this.token || getAuthToken();
    if (token) {
      (headers as Record<string, string>)['Authorization'] = `Bearer ${token}`;
    }

    // Attach optional workspace header if one is selected
    const wsId = getCurrentWorkspace();
    const mergedHeaders: any = { ...headers };
    if (wsId) {
      mergedHeaders['X-Workspace-Id'] = wsId;
    }
    const response = await fetch(url, {
      ...options,
      headers: mergedHeaders,
    }).catch((networkError) => {
      // Provide more helpful error message for network failures
      logger.error({ endpoint, error: networkError?.message }, 'api_request_error');
      throw new Error(
        `Failed to connect to API. Please check that the backend server is running. ` +
        `(Network error: ${networkError.message})`
      );
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ detail: 'Request failed' }));
      logger.warn({ endpoint, method, status: response.status, detail: error?.detail }, 'api_request_failed');
      throw new Error(error.detail || `HTTP ${response.status}`);
    }
    const durationMs = Date.now() - start;
    logger.info({ endpoint, method, status: response.status, durationMs }, 'api_request_success');
    return response.json();
  }

  // ========================
  // Authentication
  // ========================

  async signup(username: string, password: string, email?: string, fullName?: string): Promise<TokenResponse> {
    const response = await this.request<TokenResponse>('/auth/signup', {
      method: 'POST',
      body: JSON.stringify({ username, password, email, full_name: fullName }),
    });
    
    this.token = response.access_token;
    setAuthToken(response.access_token);
    setRefreshToken(response.refresh_token);
    
    return response;
  }

  async deleteAccount(): Promise<{ message: string }> {
    return this.request<{ message: string }>('/auth/me', {
      method: 'DELETE',
    });
  }

  async forgotPassword(email: string): Promise<{ message: string }> {
    return this.request<{ message: string }>('/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email }),
    });
  }

  async resetPassword(token: string, newPassword: string): Promise<{ message: string }> {
    return this.request<{ message: string }>('/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify({ token, new_password: newPassword }),
    });
  }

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

  async reflect(features: number[], modelId?: string): Promise<PredictionResponse> {
    return this.request<PredictionResponse>('/reflect', {
      method: 'POST',
      body: JSON.stringify({ features, model_id: modelId }),
    });
  }

  async submitFeedback(reflectionId: string, actual: number, comment?: string): Promise<void> {
    await this.request('/feedback', {
      method: 'POST',
      body: JSON.stringify({ reflection_id: reflectionId, actual, comment }),
    });
  }

  // ========================
  // Metrics (from Prometheus)
  // ========================

  async getMetrics(): Promise<string> {
    const url = `${this.baseURL}/metrics`;
    const token = getAuthToken();
    const headers: HeadersInit = {};
    if (token) (headers as Record<string, string>)['Authorization'] = `Bearer ${token}`;
    const response = await fetch(url, { headers });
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

  async getUnstableFeatures(): Promise<{ unstable_features: Array<{ feature: string; variance: number; mean_reflection: number; latest_reflection: number }>; total_features_tracked: number }> {
    return this.request('/metrics/unstable-features');
  }

  // ========================
  // Health Score & Recommendations (Task 4)
  // ========================

  async getModelHealthScore(modelId: string): Promise<HealthScoreResponse> {
    return this.request<HealthScoreResponse>(`/model/${modelId}/health-score`);
  }

  async getModelRecommendations(modelId: string): Promise<RecommendationResponse[]> {
    return this.request<RecommendationResponse[]>(`/model/${modelId}/recommendations`);
  }

  async setModelReferenceData(modelId: string, targetColumn?: string): Promise<{ model_id: string; file_path: string; row_count: number; columns: string[]; uploaded_at: string }> {
    return this.request(`/model/${modelId}/reference`, {
      method: 'POST',
      body: JSON.stringify({ target_column: targetColumn }),
    });
  }

  // ========================
  // LLM Monitoring (Task 7)
  // ========================

  async logLLM(log: LLMLogRequest): Promise<{ log_id: number; model_id: string; received: boolean }> {
    return this.request('/llm/log', {
      method: 'POST',
      body: JSON.stringify(log),
    });
  }

  async getLLMMetrics(modelId: string, window: string = '24h'): Promise<LLMMetricsResponse> {
    return this.request<LLMMetricsResponse>(`/llm/${modelId}/metrics?window=${window}`);
  }

  async listLLMModels(): Promise<{ models: string[]; total: number }> {
    return this.request('/llm/models');
  }

  async listLLMLogs(modelId?: string, limit: number = 50): Promise<import('@/types/api').LLMLogEntry[]> {
    const params = new URLSearchParams();
    if (modelId) params.append('model_id', modelId);
    params.append('limit', String(limit));
    return this.request(`/llm/logs?${params.toString()}`);
  }

  // ========================
  // Health View (Task 5)
  // ========================

  async getPlatformHealth(): Promise<PlatformHealthResponse> {
    return this.request<PlatformHealthResponse>('/health');
  }

  async getAllModelsHealth(): Promise<SimpleModelHealthResponse[]> {
    return this.request<SimpleModelHealthResponse[]>('/health/models');
  }

  async getModelHealthSimple(modelId: string): Promise<SimpleModelHealthResponse> {
    return this.request<SimpleModelHealthResponse>(`/model/${modelId}/health-simple`);
  }

  async getOnboardingStatus(): Promise<OnboardingStatusResponse> {
    return this.request<OnboardingStatusResponse>('/onboarding/status');
  }

  async getPlainMetrics(): Promise<{ metrics: Array<{ technical: string; plain: string; value: number }> }> {
    return this.request('/metrics/plain');
  }

  // ========================
  // LLM Evaluation
  // ========================

  async runEvaluation(req: EvalRunRequest): Promise<EvalRunResponse> {
    return this.request<EvalRunResponse>('/api/v1/evaluation/run', {
      method: 'POST',
      body: JSON.stringify(req),
    });
  }

  async getEvalMetrics(): Promise<EvalMetricsResponse> {
    return this.get<EvalMetricsResponse>('/api/v1/evaluation/metrics');
  }

  async listDatasets(): Promise<DatasetResponse[]> {
    return this.get<DatasetResponse[]>('/api/v1/evaluation/datasets');
  }

  async createDataset(name: string, cases: EvalRunRequest['cases'], description?: string): Promise<DatasetResponse> {
    return this.request<DatasetResponse>('/api/v1/evaluation/datasets', {
      method: 'POST',
      body: JSON.stringify({ name, description, cases }),
    });
  }

  async getDataset(id: string): Promise<DatasetResponse> {
    return this.get<DatasetResponse>(`/api/v1/evaluation/datasets/${id}`);
  }

  // ========================
  // Prompt Registry
  // ========================

  async createPrompt(req: PromptCreateRequest): Promise<PromptResponse> {
    return this.request<PromptResponse>('/api/v1/prompts', {
      method: 'POST',
      body: JSON.stringify(req),
    });
  }

  async listPrompts(): Promise<PromptSummaryResponse[]> {
    return this.get<PromptSummaryResponse[]>('/api/v1/prompts');
  }

  async getPrompt(id: string): Promise<PromptResponse> {
    return this.get<PromptResponse>(`/api/v1/prompts/${id}`);
  }

  async createPromptVersion(id: string, template: string, commitMessage?: string, autoEval = true): Promise<PromptVersionResponse> {
    return this.request<PromptVersionResponse>(`/api/v1/prompts/${id}/versions`, {
      method: 'POST',
      body: JSON.stringify({ template, commitMessage, autoEval }),
    });
  }

  async diffPromptVersions(promptId: string, fromVersion: number, toVersion: number): Promise<PromptDiffResponse> {
    return this.request<PromptDiffResponse>('/api/v1/prompts/diff', {
      method: 'POST',
      body: JSON.stringify({ promptId, fromVersion, toVersion }),
    });
  }

  // ========================
  // What-If Sandbox
  // ========================

  private async postFormData<T>(endpoint: string, formData: FormData): Promise<T> {
    const url = `${this.baseURL}${endpoint}`;
    const headers: Record<string, string> = {};
    const token = this.token || getAuthToken();
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
    const wsId = getCurrentWorkspace();
    if (wsId) {
      headers['X-Workspace-Id'] = wsId;
    }
    const response = await fetch(url, {
      method: 'POST',
      headers,
      body: formData,
    });
    if (!response.ok) {
      const error = await response.json().catch(() => ({ detail: 'Request failed' }));
      throw new Error(error.detail || `HTTP ${response.status}`);
    }
    return response.json();
  }

  async analyzeSandbox(file: File, modelId: string, baselineWindow: string = 'last_30_days'): Promise<SandboxAnalyzeResponse> {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('model_id', modelId);
    formData.append('baseline_window', baselineWindow);
    return this.postFormData<SandboxAnalyzeResponse>('/api/v1/sandbox/analyze', formData);
  }

  async listSandboxModels(): Promise<SandboxModelsResponse> {
    return this.get<SandboxModelsResponse>('/api/v1/sandbox/models');
  }

  async getReflectionScore(modelId?: string): Promise<{ score: number; status: string; message: string }> {
    const params = modelId ? `?model_id=${modelId}` : '';
    return this.get(`/analytics/reflection-score${params}`);
  }

  async getMirrorDifferential(modelId?: string): Promise<{ value: number; trend: number; status: string }> {
    const params = modelId ? `?model_id=${modelId}` : '';
    return this.get(`/analytics/mirror-differential${params}`);
  }

  async getModelHealth(): Promise<Array<{ id: string; name: string; score: number; status: string; lastChecked: string }>> {
    return this.get('/analytics/health');
  }

  async getRecentAlerts(): Promise<Array<{ id: string; severity: string; message: string; modelId: string; timestamp: string }>> {
    return this.get('/alerts/recent');
  }

  async getActionQueue(): Promise<Array<{ id: string; priority: string; message: string; modelId: string; action: string }>> {
    return this.get('/actions/queue');
  }
}

// Export singleton instance
export const api = new APIClient();

// Export default for convenience
export default api;
