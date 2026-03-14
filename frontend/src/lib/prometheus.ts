// Prometheus API service for fetching metrics

const PROMETHEUS_URL = typeof window !== 'undefined' 
  ? (process.env.NEXT_PUBLIC_PROMETHEUS_URL || 'http://localhost:9090')
  : 'http://localhost:9090';

export interface PrometheusMetric {
  metric: Record<string, string>;
  value: [number, string];
}

export interface PrometheusQueryResult {
  status: string;
  data: {
    resultType: string;
    result: PrometheusMetric[];
  };
}

export async function queryPrometheus(query: string): Promise<PrometheusMetric[]> {
  if (typeof window === 'undefined') return []; // Server-side rendering guard
  
  try {
    const response = await fetch(
      `${PROMETHEUS_URL}/api/v1/query?query=${encodeURIComponent(query)}`,
      { signal: AbortSignal.timeout(5000) }
    );
    
    if (!response.ok) {
      console.warn(`Prometheus query failed: ${response.statusText}`);
      return [];
    }
    
    const data: PrometheusQueryResult = await response.json();
    
    if (data.status !== 'success') {
      console.warn(`Prometheus returned error: ${data.status}`);
      return [];
    }
    
    return data.data.result;
  } catch (error) {
    console.warn('Error querying Prometheus:', error);
    return [];
  }
}

export async function queryRangePrometheus(
  query: string,
  start: number,
  end: number,
  step: string = '1m'
): Promise<{ time: number; value: number }[]> {
  if (typeof window === 'undefined') return []; // Server-side rendering guard
  
  try {
    const response = await fetch(
      `${PROMETHEUS_URL}/api/v1/query_range?query=${encodeURIComponent(query)}&start=${start}&end=${end}&step=${step}`,
      { signal: AbortSignal.timeout(5000) }
    );
    
    if (!response.ok) {
      console.warn(`Prometheus query failed: ${response.statusText}`);
      return [];
    }
    
    const data: PrometheusQueryResult = await response.json();
    
    if (data.status !== 'success') {
      console.warn(`Prometheus returned error: ${data.status}`);
      return [];
    }
    
    return data.data.result.map((item) => ({
      time: item.value[0],
      value: parseFloat(item.value[1]),
    }));
  } catch (error) {
    console.warn('Error querying Prometheus:', error);
    return [];
  }
}

// Helper to get current metric value
export async function getMetricValue(query: string): Promise<number | null> {
  const results = await queryPrometheus(query);
  
  if (results.length === 0) {
    return null;
  }
  
  return parseFloat(results[0].value[1]);
}

// ML Model Metrics
export const METRICS = {
  dataDrift: 'model_data_drift',
  predictionDrift: 'model_prediction_drift',
  accuracy: 'model_accuracy',
  precision: 'model_precision',
  recall: 'model_recall',
  f1: 'model_f1',
  missingValues: 'model_missing_values_ratio',
  requestsTotal: 'model_requests_total',
};
