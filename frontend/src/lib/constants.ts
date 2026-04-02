/**
 * Shared constants used across the frontend application.
 * Centralizes magic numbers and thresholds for consistency.
 */

// ========================
// Drift Thresholds
// ========================

export const DRIFT_THRESHOLDS = {
  /** Drift score below this is considered healthy */
  HEALTHY: 0.15,
  /** Drift score above this is considered warning */
  WARNING: 0.30,
  /** Drift score above this is considered critical */
  CRITICAL: 0.60,
} as const;

// ========================
// Confidence Thresholds
// ========================

export const CONFIDENCE_THRESHOLDS = {
  /** Confidence above this is considered high */
  HIGH: 0.8,
  /** Confidence above this is considered medium */
  MEDIUM: 0.6,
} as const;

// ========================
// Polling / Refresh Intervals (ms)
// ========================

export const POLLING_INTERVALS = {
  /** Dashboard metrics refresh interval */
  DASHBOARD_METRICS: 30_000,
  /** Manual refresh debounce */
  REFRESH_DEBOUNCE: 1_000,
  /** AI response simulation delay */
  AI_RESPONSE_DELAY: 350,
} as const;

// ========================
// Iris Model Defaults
// ========================

export const IRIS_FEATURES = ['sepal_length', 'sepal_width', 'petal_length', 'petal_width'] as const;
export const IRIS_CLASSES = ['setosa', 'versicolor', 'virginica'] as const;

/** Default Iris feature values (setosa sample) */
export const IRIS_DEFAULT_VALUES: Record<string, number> = {
  sepal_length: 5.1,
  sepal_width: 3.5,
  petal_length: 1.4,
  petal_width: 0.2,
};

/** Quick-fill sample values per class */
export const IRIS_SAMPLE_VALUES: Record<string, Record<string, number>> = {
  setosa: { sepal_length: 5.1, sepal_width: 3.5, petal_length: 1.4, petal_width: 0.2 },
  versicolor: { sepal_length: 6.0, sepal_width: 2.7, petal_length: 5.1, petal_width: 1.6 },
  virginica: { sepal_length: 6.5, sepal_width: 3.0, petal_length: 5.5, petal_width: 1.8 },
};

// ========================
// Feature Stability
// ========================

export const STABILITY = {
  /** Variance above this makes a feature "unstable" */
  VARIANCE_THRESHOLD: 0.05,
  /** Max drift history entries to keep */
  MAX_HISTORY_ENTRIES: 50,
} as const;

// ========================
// Local Storage Keys
// ========================

export const STORAGE_KEYS = {
  AUTH_TOKEN: 'auth_token',
  REFRESH_TOKEN: 'refresh_token',
  USER_INFO: 'user_info',
  RECENT_PROMPTS: 'drift_recent_prompts',
} as const;
