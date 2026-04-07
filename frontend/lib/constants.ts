export const APP_NAME = 'Drift'
export const APP_DESCRIPTION = 'ML Model Monitoring Platform'

export const TIME_RANGES = {
  '1h': 'Last Hour',
  '6h': 'Last 6 Hours',
  '24h': 'Last 24 Hours',
  '7d': 'Last 7 Days',
  '30d': 'Last 30 Days',
} as const

export const DEFAULT_TIME_RANGE = '24h'

export const DRIFT_THRESHOLDS = {
  warning: 0.3,
  critical: 0.6,
}

export const MODEL_TYPES = ['classification', 'regression', 'clustering'] as const

export const FRAMEWORKS = [
  'sklearn',
  'xgboost',
  'lightgbm',
  'pytorch',
  'tensorflow',
  'huggingface',
] as const