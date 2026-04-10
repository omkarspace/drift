export const APP_NAME = 'Darpan'
export const APP_DESCRIPTION = 'The Reflexive Observer ML Monitoring Platform'

export const TIME_RANGES = {
  '1h': 'Last Hour',
  '6h': 'Last 6 Hours',
  '24h': 'Last 24 Hours',
  '7d': 'Last 7 Days',
  '30d': 'Last 30 Days',
} as const

export const DEFAULT_TIME_RANGE = '24h'

export const REFLECTION_THRESHOLDS = {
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