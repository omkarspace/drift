"use client"

import { useEffect, useState, useRef } from "react"
import { 
  Play, 
  RefreshCw, 
  AlertCircle, 
  CheckCircle2, 
  TrendingUp,
  ChevronDown,
  ChevronRight,
  Beaker
} from "lucide-react"

interface FeatureDrift {
  feature_name: string
  drift_score: number
  drift_method: string
  reference_mean: number
  current_mean: number
  reference_std: number
  current_std: number
}

interface PredictionResult {
  prediction: number
  prediction_class: string
  probabilities: number[]
  confidence: number
  model_version: string
  request_id: string
  timestamp: string
}

interface DriftAnalysis {
   overall_drift: number
   feature_drift: FeatureDrift[]
   drifted_features: string[]
   recommendation: string
 }

const IRIS_SAMPLE_VALUES = {
  setosa: { sepal_length: 5.1, sepal_width: 3.5, petal_length: 1.4, petal_width: 0.2 },
  versicolor: { sepal_length: 7.0, sepal_width: 3.2, petal_length: 4.7, petal_width: 1.4 },
  virginica: { sepal_length: 6.3, sepal_width: 3.3, petal_length: 6.0, petal_width: 2.5 },
}

interface PredictionPlaygroundProps {
  modelFeatures?: string[]
  className?: string
}

export function PredictionPlayground({ 
  modelFeatures = ['sepal_length', 'sepal_width', 'petal_length', 'petal_width'],
  className
}: PredictionPlaygroundProps) {
  const [featureValues, setFeatureValues] = useState<Record<string, number>>({})
  const [prediction, setPrediction] = useState<PredictionResult | null>(null)
  const [driftAnalysis, setDriftAnalysis] = useState<DriftAnalysis | null>(null)
  const [loading, setLoading] = useState(false)
  const [showDriftDetails, setShowDriftDetails] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const defaults: Record<string, number> = {}
    modelFeatures.forEach((feature, idx) => {
      defaults[feature] = [5.1, 3.5, 1.4, 0.2][idx] || 0
    })
    setFeatureValues(defaults)
  }, [modelFeatures])

  const handleFeatureChange = (feature: string, value: number) => {
    setFeatureValues(prev => ({ ...prev, [feature]: value }))
  }

  const handlePredict = async () => {
    setLoading(true)
    setError(null)
    try {
      await new Promise(resolve => setTimeout(resolve, 500))
      
      const mockClasses = ['setosa', 'versicolor', 'virginica']
      const mockPrediction = Math.floor(Math.random() * 3)
      const mockProbabilities = [0.3, 0.5, 0.2].map((_, i) => i === mockPrediction ? 0.7 + Math.random() * 0.3 : Math.random() * 0.3)
      const sum = mockProbabilities.reduce((a, b) => a + b, 0)
      const normalizedProbs = mockProbabilities.map(p => p / sum)
      
      setPrediction({
        prediction: mockPrediction,
        prediction_class: mockClasses[mockPrediction],
        probabilities: normalizedProbs,
        confidence: normalizedProbs[mockPrediction],
        model_version: "1.0.0",
        request_id: `req_${Date.now()}`,
        timestamp: new Date().toISOString(),
      })
      
    } catch (err) {
      setError(err instanceof Error ? err.message : "Prediction failed")
    } finally {
      setLoading(false)
    }
  }

  const getDriftColor = (score: number) => {
    if (score < 0.1) return "text-green-500"
    if (score < 0.2) return "text-yellow-500"
    return "text-red-500"
  }

  const getDriftBg = (score: number) => {
    if (score < 0.1) return "bg-green-500/10 border-green-500/30"
    if (score < 0.2) return "bg-yellow-500/10 border-yellow-500/30"
    return "bg-red-500/10 border-red-500/30"
  }

  return (
    <div className={`space-y-6 ${className}`}>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Beaker className="w-5 h-5" />
          <h2 className="text-lg font-semibold">Prediction Playground</h2>
        </div>
      </div>

      <div className="space-y-4">
        <h3 className="text-sm font-medium text-muted-foreground">Input Features</h3>
        <div className="grid grid-cols-2 gap-4">
          {modelFeatures.map((feature) => (
            <div key={feature} className="space-y-1">
              <label htmlFor={`feature-${feature}`} className="text-sm font-medium capitalize">
                {feature.replace('_', ' ')}
              </label>
              <input
                id={`feature-${feature}`}
                type="number"
                inputMode="decimal"
                autoComplete="off"
                step="0.1"
                value={featureValues[feature] || 0}
                onChange={(e) => handleFeatureChange(feature, parseFloat(e.target.value) || 0)}
                className="w-full px-3 py-2 border rounded-lg font-mono text-sm"
              />
            </div>
          ))}
        </div>
        
        <div className="flex flex-wrap gap-2">
          <span className="text-sm text-muted-foreground">Quick values:</span>
          <button
            onClick={() => setFeatureValues(IRIS_SAMPLE_VALUES.setosa)}
            className="text-xs px-3 py-2 min-h-[44px] bg-muted rounded hover:bg-muted/80"
          >
            Setosa (0)
          </button>
          <button
            onClick={() => setFeatureValues(IRIS_SAMPLE_VALUES.versicolor)}
            className="text-xs px-3 py-2 min-h-[44px] bg-muted rounded hover:bg-muted/80"
          >
            Versicolor (1)
          </button>
          <button
            onClick={() => setFeatureValues(IRIS_SAMPLE_VALUES.virginica)}
            className="text-xs px-3 py-2 min-h-[44px] bg-muted rounded hover:bg-muted/80"
          >
            Virginica (2)
          </button>
        </div>
      </div>

      <button
        onClick={handlePredict}
        disabled={loading}
        className="w-full py-4 rounded-lg font-medium flex items-center justify-center gap-2 min-h-[44px] bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
      >
        {loading ? (
          <RefreshCw className="w-4 h-4 animate-spin" />
        ) : (
          <Play className="w-4 h-4" />
        )}
        {loading ? "Analyzing..." : "Predict & Analyze Drift"}
      </button>

      {error && (
        <div className="p-4 bg-red-500/10 border border-red-500/30 rounded-lg flex items-center gap-2 text-red-500">
          <AlertCircle className="w-5 h-5" />
          {error}
        </div>
      )}

      {prediction && (
        <div className="space-y-4">
          <h3 className="text-sm font-medium text-muted-foreground">Prediction Result</h3>
          <div className="grid grid-cols-2 gap-4">
            <div className="p-4 bg-muted/50 rounded-lg">
              <label className="text-sm text-muted-foreground">Predicted Class</label>
              <p className="text-2xl font-bold capitalize">{prediction.prediction_class}</p>
            </div>
            <div className="p-4 bg-muted/50 rounded-lg">
              <label className="text-sm text-muted-foreground">Confidence</label>
              <p className={`text-2xl font-bold ${
                prediction.confidence > 0.8 ? "text-green-500" : 
                prediction.confidence > 0.6 ? "text-yellow-500" : "text-red-500"
              }`}>
                {(prediction.confidence * 100).toFixed(1)}%
              </p>
            </div>
          </div>
          
          <div className="space-y-2">
            <label className="text-sm text-muted-foreground">Class Probabilities</label>
            {['setosa', 'versicolor', 'virginica'].map((cls, idx) => (
              <div key={cls} className="flex items-center gap-2">
                <span className="w-24 text-sm capitalize">{cls}</span>
                <div className="flex-1 h-4 bg-muted rounded-full overflow-hidden">
                  <div 
                    className={`h-full rounded-full ${
                      idx === prediction.prediction ? "bg-primary" : "bg-muted-foreground/30"
                    }`}
                    style={{ width: `${prediction.probabilities[idx] * 100}%` }}
                  />
                </div>
                <span className="w-16 text-sm text-right font-mono">
                  {(prediction.probabilities[idx] * 100).toFixed(1)}%
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {driftAnalysis && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-medium text-muted-foreground">Feature Drift Analysis</h3>
            <button
              onClick={() => setShowDriftDetails(!showDriftDetails)}
              className="text-sm flex items-center gap-1 text-muted-foreground hover:text-foreground"
            >
              {showDriftDetails ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
              Details
            </button>
          </div>

          <div className={`p-4 rounded-lg border ${getDriftBg(driftAnalysis.overall_drift)}`}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <TrendingUp className="w-5 h-5" />
                <span className="font-medium">Overall Drift Score</span>
              </div>
              <span className={`text-2xl font-bold ${getDriftColor(driftAnalysis.overall_drift)}`}>
                {(driftAnalysis.overall_drift * 100).toFixed(1)}%
              </span>
            </div>
          </div>

          {showDriftDetails && (
            <div className="space-y-2">
              {driftAnalysis.feature_drift.map((feature) => (
                <div 
                  key={feature.feature_name}
                  className={`p-3 rounded-lg border ${getDriftBg(feature.drift_score)}`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-medium capitalize">{feature.feature_name.replace('_', ' ')}</span>
                    <span className={`font-bold ${getDriftColor(feature.drift_score)}`}>
                      {(feature.drift_score * 100).toFixed(1)}%
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="p-4 bg-blue-500/10 border border-blue-500/30 rounded-lg">
            <div className="flex items-center gap-2 text-blue-600 font-medium mb-1">
              <CheckCircle2 className="w-4 h-4" />
              Recommendation
            </div>
            <p className="text-sm text-blue-600/80">{driftAnalysis.recommendation}</p>
          </div>
        </div>
      )}
    </div>
  )
}
