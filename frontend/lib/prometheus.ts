/**
 * Prometheus metrics utilities
 */

const PROMETHEUS_URL = process.env.NEXT_PUBLIC_PROMETHEUS_URL || 'http://localhost:9090'

export const METRICS = {
  mirrorDifferential: 'darpan_mirror_differential',
  predictionReflection: 'darpan_prediction_reflection',
  accuracy: 'darpan_accuracy',
  precision: 'darpan_precision',
  recall: 'darpan_recall',
  f1: 'darpan_f1_score',
  missingValues: 'darpan_missing_ratio',
}

export async function getMetricValue(metricName: string): Promise<number | null> {
  try {
    const query = `avg(${metricName})`
    const response = await fetch(
      `${PROMETHEUS_URL}/api/v1/query?query=${encodeURIComponent(query)}`
    )
    const data = await response.json()
    
    if (data.status === 'success' && data.data.result.length > 0) {
      const value = parseFloat(data.data.result[0].value[1])
      return isNaN(value) ? null : value
    }
    return null
  } catch (error) {
    console.error(`Failed to fetch metric ${metricName}:`, error)
    return null
  }
}

export async function getMetricHistory(
  metricName: string,
  duration: string = '1h'
): Promise<Array<{ timestamp: number; value: number }>> {
  try {
    const query = `avg_over_time(${metricName}[${duration}])`
    const response = await fetch(
      `${PROMETHEUS_URL}/api/v1/query_range?query=${encodeURIComponent(query)}&step=1m`
    )
    const data = await response.json()
    
    if (data.status === 'success' && data.data.result.length > 0) {
      return data.data.result[0].values.map((v: [number, string]) => ({
        timestamp: v[0] * 1000,
        value: parseFloat(v[1]),
      }))
    }
    return []
  } catch (error) {
    console.error(`Failed to fetch metric history for ${metricName}:`, error)
    return []
  }
}