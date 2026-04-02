"use client";

import { useState } from 'react';
import { Brain, Loader2, Play, AlertCircle, CheckCircle } from 'lucide-react';
import { api, PredictionResponse } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';

interface PredictionTesterProps {
  modelFeatures: string[];
  modelClasses: string[];
}

export function PredictionTester({ modelFeatures, modelClasses }: PredictionTesterProps) {
  const { isAuthenticated, backendHealth } = useAuth();
  const [features, setFeatures] = useState<number[]>(new Array(modelFeatures.length).fill(0));
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<PredictionResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleFeatureChange = (index: number, value: string) => {
    const numValue = parseFloat(value) || 0;
    const newFeatures = [...features];
    newFeatures[index] = numValue;
    setFeatures(newFeatures);
  };

  const handlePredict = async () => {
    if (!isAuthenticated) {
      setError('Please login to test predictions');
      return;
    }

    if (!backendHealth) {
      setError('Backend API is offline');
      return;
    }

    setIsLoading(true);
    setError(null);
    setResult(null);

    try {
      const prediction = await api.predict(features);
      setResult(prediction);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Prediction failed');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="bg-card rounded-lg border p-6">
      <div className="flex items-center gap-3 mb-6">
        <div className="p-2 rounded-lg bg-primary/10">
          <Brain className="h-5 w-5 text-primary" />
        </div>
        <div>
          <h3 className="font-semibold">Test Prediction</h3>
          <p className="text-sm text-muted-foreground">Try a prediction with custom input</p>
        </div>
      </div>

      {/* Feature Inputs */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        {modelFeatures.map((feature, index) => (
          <div key={feature}>
            <label className="block text-xs font-medium text-muted-foreground mb-1">
              {feature}
            </label>
            <input
              type="number"
              step="0.1"
              value={features[index]}
              onChange={(e) => handleFeatureChange(index, e.target.value)}
              className="w-full px-3 py-2 text-sm bg-background border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>
        ))}
      </div>

      {/* Predict Button */}
      <button
        onClick={handlePredict}
        disabled={isLoading || !isAuthenticated || !backendHealth}
        aria-label="Run prediction"
        className="w-full flex items-center justify-center gap-2 px-4 py-4 min-h-[44px] bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 focus:ring-offset-background"
      >
        {isLoading ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            Predicting...
          </>
        ) : (
          <>
            <Play className="h-4 w-4" />
            Run Prediction
          </>
        )}
      </button>

      {/* Error Message */}
      {error && (
        <div className="mt-4 flex items-center gap-2 p-3 rounded-lg bg-red-500/10 text-red-500 text-sm">
          <AlertCircle className="h-4 w-4 flex-shrink-0" />
          {error}
        </div>
      )}

      {/* Result */}
      {result && (
        <div className="mt-4 p-4 rounded-lg bg-green-500/10 border border-green-500/20">
          <div className="flex items-center gap-2 mb-3">
            <CheckCircle className="h-4 w-4 text-green-500" />
            <span className="font-medium text-green-500">Prediction Result</span>
          </div>
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <span className="text-muted-foreground">Class:</span>
              <p className="font-semibold">{result.prediction_class}</p>
            </div>
            <div>
              <span className="text-muted-foreground">Prediction:</span>
              <p className="font-semibold">{result.prediction}</p>
            </div>
            <div className="col-span-2">
              <span className="text-muted-foreground">Probabilities:</span>
              <div className="mt-1 space-y-1">
                {result.probabilities.map((prob, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <span className="text-xs w-20">{modelClasses[i] || `Class ${i}`}</span>
                    <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden">
                      <div
                        className="h-full bg-primary rounded-full"
                        style={{ width: `${prob * 100}%` }}
                      />
                    </div>
                    <span className="text-xs w-12 text-right">{(prob * 100).toFixed(1)}%</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Login Prompt */}
      {!isAuthenticated && (
        <div className="mt-4 p-3 rounded-lg bg-muted text-sm text-center">
          <a href="/login" className="text-primary hover:underline">Sign in</a> to test predictions
        </div>
      )}
    </div>
  );
}
