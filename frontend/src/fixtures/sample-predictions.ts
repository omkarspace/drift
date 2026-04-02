/**
 * Sample prediction and drift analysis data for demonstration and fallback.
 */

export interface FeatureDrift {
  feature_name: string;
  drift_score: number;
  drift_method: string;
  reference_mean: number;
  current_mean: number;
  reference_std: number;
  current_std: number;
}

export interface PredictionResult {
  prediction: number;
  prediction_class: string;
  probabilities: number[];
  confidence: number;
  model_version: string;
  request_id: string;
  timestamp: string;
}

export interface DriftAnalysis {
  overall_drift: number;
  feature_drift: FeatureDrift[];
  drifted_features: string[];
  recommendation: string;
}

export const samplePrediction: PredictionResult = {
  prediction: 1,
  prediction_class: "versicolor",
  probabilities: [0.02, 0.85, 0.13],
  confidence: 0.85,
  model_version: "1.0.0",
  request_id: "pred-sample-001",
  timestamp: new Date().toISOString(),
};

export const sampleDriftAnalysis: DriftAnalysis = {
  overall_drift: 0.38,
  feature_drift: [
    {
      feature_name: "sepal_length",
      drift_score: 0.12,
      drift_method: "KL-Divergence",
      reference_mean: 5.84,
      current_mean: 5.92,
      reference_std: 0.83,
      current_std: 0.87,
    },
    {
      feature_name: "sepal_width",
      drift_score: 0.08,
      drift_method: "KL-Divergence",
      reference_mean: 3.05,
      current_mean: 3.02,
      reference_std: 0.43,
      current_std: 0.45,
    },
    {
      feature_name: "petal_length",
      drift_score: 0.45,
      drift_method: "Wasserstein",
      reference_mean: 3.76,
      current_mean: 4.21,
      reference_std: 1.76,
      current_std: 1.89,
    },
    {
      feature_name: "petal_width",
      drift_score: 0.52,
      drift_method: "Wasserstein",
      reference_mean: 1.20,
      current_mean: 1.42,
      reference_std: 0.76,
      current_std: 0.82,
    },
  ],
  drifted_features: ["petal_length", "petal_width"],
  recommendation: "Model retraining recommended. Significant drift detected in petal features.",
};
