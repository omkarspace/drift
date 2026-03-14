/**
 * K6 Load Testing for ML Model API
 * Run with: k6 run tests/load/k6-api-test.js
 * 
 * Configuration:
 * - Base URL: Set via K6_BASE_URL environment variable
 * - API Key: Set via K6_API_KEY environment variable
 */

import http from 'k6/http';
import { check, sleep, group } from 'k6';
import { Counter, Rate, Trend } from 'k6/metrics';

// Custom metrics
const predictionsMade = new Counter('predictions_made');
const predictionFailures = new Counter('prediction_failures');
const predictionDuration = new Trend('prediction_duration_ms');
const healthCheckDuration = new Trend('health_check_duration_ms');
const modelInfoDuration = new Trend('model_info_duration_ms');
const errorRate = new Rate('error_rate');

// Configuration
const BASE_URL = __ENV.K6_BASE_URL || 'http://localhost:8000';
const API_KEY = __ENV.K6_API_KEY || 'test_api_key_123';
const VUS = __ENV.K6_VUS ? parseInt(__ENV.K6_VUS) : 10;
const DURATION = __ENV.K6_DURATION || '1m';

// Test options
export const options = {
  scenarios: {
    // Smoke test - light load
    smoke: {
      executor: 'constant-vus',
      vus: 1,
      duration: '30s',
      tags: { test_type: 'smoke' },
    },
    
    // Load test - normal load
    load: {
      executor: 'ramping-vus',
      startVUs: 0,
      stages: [
        { duration: '30s', target: VUS },    // Ramp up
        { duration: DURATION, target: VUS }, // Stay at load
        { duration: '30s', target: 0 },       // Ramp down
      ],
      tags: { test_type: 'load' },
    },
    
    // Stress test - high load
    stress: {
      executor: 'ramping-vus',
      startVUs: 0,
      stages: [
        { duration: '1m', target: VUS * 2 },
        { duration: '2m', target: VUS * 2 },
        { duration: '1m', target: 0 },
      ],
      tags: { test_type: 'stress' },
    },
    
    // Spike test - sudden burst
    spike: {
      executor: 'ramping-vus',
      startVUs: 0,
      stages: [
        { duration: '10s', target: VUS },
        { duration: '30s', target: VUS * 5 },  // Spike up
        { duration: '1m', target: VUS },      // Return to normal
        { duration: '30s', target: 0 },        // Ramp down
      ],
      tags: { test_type: 'spike' },
    },
  },
  
  thresholds: {
    // Performance thresholds
    http_req_duration: ['p(95)<500', 'p(99)<1000'],  // 95% < 500ms, 99% < 1s
    http_req_failed: ['rate<0.05'],  // Less than 5% errors
    predictions_duration_ms: ['p(95)<300'],  // Prediction P95 < 300ms
  },
};

// Request headers
const headers = {
  'Content-Type': 'application/json',
  'X-API-Key': API_KEY,
};

// Helper function to generate random Iris data
function generateIrisData() {
  return {
    sepal_length: Math.round((Math.random() * 4 + 4) * 10) / 10,
    sepal_width: Math.round((Math.random() * 2.5 + 2) * 10) / 10,
    petal_length: Math.round((Math.random() * 6 + 1) * 10) / 10,
    petal_width: Math.round((Math.random() * 2.4 + 0.1) * 10) / 10,
  };
}

export default function () {
  // Run different test scenarios
  group('Health Check', () => {
    const res = http.get(`${BASE_URL}/health`);
    healthCheckDuration.add(res.timings.duration);
    
    const success = check(res, {
      'health status 200': (r) => r.status === 200,
      'health has status field': (r) => r.json('status') !== undefined,
    });
    
    errorRate.add(success ? 0 : 1);
  });
  
  group('Model Info', () => {
    const res = http.get(`${BASE_URL}/model/info`, { headers });
    modelInfoDuration.add(res.timings.duration);
    
    const success = check(res, {
      'model info status 200': (r) => r.status === 200,
      'has model version': (r) => r.json('model_version') !== undefined,
    });
    
    errorRate.add(success ? 0 : 1);
  });
  
  group('Predictions', () => {
    const data = generateIrisData();
    const res = http.post(
      `${BASE_URL}/predict`,
      JSON.stringify(data),
      { headers }
    );
    
    predictionDuration.add(res.timings.duration);
    
    const success = check(res, {
      'prediction status 200': (r) => r.status === 200,
      'has prediction_id': (r) => r.json('prediction_id') !== undefined,
      'has prediction': (r) => r.json('prediction') !== undefined,
    });
    
    if (success) {
      predictionsMade.add(1);
    } else {
      predictionFailures.add(1);
      if (res.status === 429) {
        // Rate limited - back off
        sleep(2);
      }
    }
    
    errorRate.add(success ? 0 : 1);
  });
  
  group('Feedback', () => {
    // Submit feedback occasionally (10% of requests)
    if (Math.random() < 0.1) {
      const payload = {
        prediction_id: `test-${Math.floor(Math.random() * 1000)}`,
        actual: Math.floor(Math.random() * 3),
      };
      
      const res = http.post(
        `${BASE_URL}/feedback`,
        JSON.stringify(payload),
        { headers }
      );
      
      // 404 is acceptable (prediction not found in test)
      const success = check(res, {
        'feedback status 200 or 404': (r) => r.status === 200 || r.status === 404,
      });
      
      errorRate.add(success ? 0 : 1);
    }
  });
  
  group('Metrics', () => {
    // Check metrics less frequently
    if (__ITER % 10 === 0) {
      const res = http.get(`${BASE_URL}/metrics`);
      
      const success = check(res, {
        'metrics status 200': (r) => r.status === 200,
        'has prometheus format': (r) => r.body.includes('model_'),
      });
      
      errorRate.add(success ? 0 : 1);
    }
  });
  
  // Random wait between requests
  sleep(Math.random() * 2 + 0.5);
}

// Summary handler
export function handleSummary(data) {
  return {
    'stdout': textSummary(data, { indent: ' ', enableColors: true }),
    'summary.json': JSON.stringify(data),
  };
}

// Text summary formatter
function textSummary(data, opts) {
  const indent = opts.indent || '';
  let output = `${indent}Test Summary:\n`;
  
  if (data.metrics.http_req_duration) {
    const duration = data.metrics.http_req_duration.values;
    output += `${indent}  Response Time:\n`;
    output += `${indent}    avg: ${duration.avg.toFixed(2)}ms\n`;
    output += `${indent}    p95: ${duration['p(95)'].toFixed(2)}ms\n`;
    output += `${indent}    p99: ${duration['p(99)'].toFixed(2)}ms\n`;
  }
  
  if (data.metrics.http_reqs) {
    const reqs = data.metrics.http_reqs.values;
    output += `${indent}  Requests:\n`;
    output += `${indent}    total: ${reqs.count}\n`;
    output += `${indent}    rate: ${reqs.rate.toFixed(2)}/s\n`;
  }
  
  if (data.metrics.http_req_failed) {
    const failed = data.metrics.http_req_failed.values;
    output += `${indent}  Errors: ${(failed.rate * 100).toFixed(2)}%\n`;
  }
  
  return output;
}
