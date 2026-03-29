"use client"

import { useEffect, useState, useRef } from "react"
import { 
  Play, 
  RefreshCw, 
  AlertCircle, 
  CheckCircle2, 
  TrendingUp,
  Info,
  ChevronDown,
  ChevronRight,
  Copy,
  Beaker
} from "lucide-react"
import { cn } from "@/lib/utils"
import { api } from "@/lib/api"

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

// Helper function to deeply compare two arrays of strings
const isDeepEqual = (arr1: string[], arr2: string[]): boolean => {
   if (arr1.length !== arr2.length) return false
   const sorted1 = [...arr1].sort()
   const sorted2 = [...arr2].sort()
   for (let i = 0; i < sorted1.length; i++) {
     if (sorted1[i] !== sorted2[i]) return false
   }
   return true
 }

// Sample prediction result
const samplePrediction: PredictionResult = {
   prediction: 1,
   prediction_class: "versicolor",
   probabilities: [0.02, 0.85, 0.13],
   confidence: 0.85,
   model_version: "1.0.0",
   request_id: "pred-" + Math.random().toString(36).substr(2, 9),
   timestamp: new Date().toISOString()
 }

// Sample drift analysis
const sampleDriftAnalysis: DriftAnalysis = {
   overall_drift: 0.38,
   feature_drift: [
     {
       feature_name: "sepal_length",
       drift_score: 0.12,
       drift_method: "KL-Divergence",
       reference_mean: 5.84,
       current_mean: 5.92,
       reference_std: 0.83,
       current_std: 0.87
     },
     {
       feature_name: "sepal_width",
       drift_score: 0.08,
       drift_method: "KL-Divergence",
       reference_mean: 3.05,
       current_mean: 3.02,
       reference_std: 0.43,
       current_std: 0.45
     },
     {
       feature_name: "petal_length",
       drift_score: 0.45,
       drift_method: "Wasserstein",
       reference_mean: 3.76,
       current_mean: 4.21,
       reference_std: 1.76,
       current_std: 1.89
     },
     {
       feature_name: "petal_width",
       drift_score: 0.52,
       drift_method: "Wasserstein",
       reference_mean: 1.20,
       current_mean: 1.42,
       reference_std: 0.76,
       current_std: 0.82
     }
   ],
   drifted_features: ["petal_length", "petal_width"],
   recommendation: "Model retraining recommended. Significant drift detected in petal features."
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
   // Use ref to store previous modelFeatures for deep comparison
   const modelFeaturesRef = useRef(modelFeatures)
   // Lightweight skeleton render while loading is in progress (Phase 1 UX polish)
   if (loading) {
     return (
       <div className={cn("space-y-6", className)}>
         <div className="h-6 bg-muted/20 rounded w-3/5" />
         <div className="h-8 bg-muted/20 rounded w-4/5" />
         <div className="h-32 bg-muted/20 rounded" />
       </div>
     )
   }

   // Update featureValues when modelFeatures changes (by value, not reference)
   useEffect(() => {
     // Check if current modelFeatures is deeply equal to the ref (previous modelFeatures)
     if (!isDeepEqual(modelFeatures, modelFeaturesRef.current)) {
       // If not deeply equal, set featureValues state to default values based on current modelFeatures
       const defaults: Record<string, number> = {}
       modelFeatures.forEach((feature, idx) => {
         defaults[feature] = [5.1, 3.5, 1.4, 0.2][idx] || 0
       })
       setFeatureValues(defaults)
       // Update the ref to the current modelFeatures
       modelFeaturesRef.current = modelFeatures
     }
   }, [modelFeatures]) // Run whenever modelFeatures changes (by reference)

  const handleFeatureChange = (feature: string, value: number) => {
    setFeatureValues(prev => ({ ...prev, [feature]: value }))
  }

  const handlePredict = async () => {
    setLoading(true)
    setError(null)
    try {
      const featureArray = modelFeatures.map(f => featureValues[f] || 0)
      const result = await api.predict(featureArray)
      
      const classes = ['setosa', 'versicolor', 'virginica']
      setPrediction({
        prediction: result.prediction,
        prediction_class: classes[result.prediction] || `class_${result.prediction}`,
        probabilities: result.probabilities || [],
        confidence: result.probabilities ? Math.max(...result.probabilities) : 0,
        model_version: result.model_version || "1.0.0",
        request_id: result.request_id,
        timestamp: result.timestamp,
      })
      
    } catch (err) {
      setError(err instanceof Error ? err.message : "Prediction failed")
    } finally {
      setLoading(false)
    }
  }

  const getDriftColor = (score: number) => {
    if (score < 0.15) return "text-green-500"
    if (score < 0.30) return "text-yellow-500"
    return "text-red-500"
  }

  const getDriftBg = (score: number) => {
    if (score < 0.15) return "bg-green-50 border-green-200"
    if (score < 0.30) return "bg-yellow-50 border-yellow-200"
    return "bg-red-50 border-red-200"
  }

  return (
    <div className={cn("space-y-6", className)}>
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Beaker className="w-5 h-5" />
          <h2 className="text-lg font-semibold">Prediction Playground</h2>
        </div>
        <Info className="w-4 h-4 text-muted-foreground" />
      </div>

      {/* Feature Inputs */}
      <div className="space-y-4">
        <h3 className="text-sm font-medium text-muted-foreground">Input Features</h3>
        <div className="grid grid-cols-2 gap-4">
          {modelFeatures.map((feature) => (
            <div key={feature} className="space-y-1">
              <label className="text-sm font-medium capitalize">
                {feature.replace('_', ' ')}
              </label>
              <input
                type="number"
                step="0.1"
                value={featureValues[feature] || 0}
                onChange={(e) => handleFeatureChange(feature, parseFloat(e.target.value) || 0)}
                className="w-full px-3 py-2 border rounded-lg font-mono text-sm"
              />
            </div>
          ))}
        </div>
        
        {/* Quick Values */}
        <div className="flex flex-wrap gap-2">
          <span className="text-sm text-muted-foreground">Quick values:</span>
          <button
            onClick={() => setFeatureValues({
              sepal_length: 5.1, sepal_width: 3.5, petal_length: 1.4, petal_width: 0.2
            })}
            aria-label="Set test values for Setosa class"
            className="text-xs px-3 py-2 min-h-[44px] bg-muted rounded hover:bg-muted/80 transition-colors"
          >
            Setosa (0)
          </button>
          <button
            onClick={() => setFeatureValues({
              sepal_length: 6.0, sepal_width: 2.7, petal_length: 5.1, petal_width: 1.6
            })}
            aria-label="Set test values for Versicolor class"
            className="text-xs px-3 py-2 min-h-[44px] bg-muted rounded hover:bg-muted/80 transition-colors"
          >
            Versicolor (1)
          </button>
          <button
            onClick={() => setFeatureValues({
              sepal_length: 6.5, sepal_width: 3.0, petal_length: 5.5, petal_width: 1.8
            })}
            aria-label="Set test values for Virginica class"
            className="text-xs px-3 py-2 min-h-[44px] bg-muted rounded hover:bg-muted/80 transition-colors"
          >
            Virginica (2)
          </button>
        </div>
      </div>

      {/* Predict Button */}
      <button
        onClick={handlePredict}
        disabled={loading}
        aria-label="Run prediction with current feature values"
        className={cn(
          "w-full py-4 rounded-lg font-medium flex items-center justify-center gap-2 min-h-[44px]",
          "bg-primary text-primary-foreground hover:bg-primary/90",
          "disabled:opacity-50 disabled:cursor-not-allowed",
          "focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 focus:ring-offset-background"
        )}
      >
        {loading ? (
          <RefreshCw className="w-4 h-4 animate-spin" />
        ) : (
          <Play className="w-4 h-4" />
        )}
        {loading ? "Analyzing..." : "Predict & Analyze Drift"}
      </button>

      {/* Error */}
      {error && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-lg flex items-center gap-2 text-red-700">
          <AlertCircle className="w-5 h-5" />
          {error}
        </div>
      )}

      {/* Prediction Result */}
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
              <p className={cn(
                "text-2xl font-bold",
                prediction.confidence > 0.8 ? "text-green-500" : 
                prediction.confidence > 0.6 ? "text-yellow-500" : "text-red-500"
              )}>
                {(prediction.confidence * 100).toFixed(1)}%
              </p>
            </div>
          </div>
          
          {/* Probabilities */}
          <div className="space-y-2">
            <label className="text-sm text-muted-foreground">Class Probabilities</label>
            {['setosa', 'versicolor', 'virginica'].map((cls, idx) => (
              <div key={cls} className="flex items-center gap-2">
                <span className="w-24 text-sm capitalize">{cls}</span>
                <div className="flex-1 h-4 bg-muted rounded-full overflow-hidden">
                  <div 
                    className={cn(
                      "h-full rounded-full",
                      idx === prediction.prediction ? "bg-primary" : "bg-muted-foreground/30"
                    )}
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

      {/* Drift Analysis */}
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

          {/* Overall Drift */}
          <div className={cn(
            "p-4 rounded-lg border",
            getDriftBg(driftAnalysis.overall_drift)
          )}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <TrendingUp className="w-5 h-5" />
                <span className="font-medium">Overall Drift Score</span>
              </div>
              <span className={cn("text-2xl font-bold", getDriftColor(driftAnalysis.overall_drift))}>
                {(driftAnalysis.overall_drift * 100).toFixed(1)}%
              </span>
            </div>
            {driftAnalysis.drifted_features.length > 0 && (
              <p className="text-sm mt-2">
                Drifted features: {driftAnalysis.drifted_features.join(', ')}
              </p>
            )}
          </div>

          {/* Drift Details */}
          {showDriftDetails && (
            <div className="space-y-2">
              {driftAnalysis.feature_drift.map((feature) => (
                <div 
                  key={feature.feature_name}
                  className={cn(
                    "p-3 rounded-lg border",
                    feature.drift_score > 0.3 ? "bg-red-50 border-red-200" : 
                    feature.drift_score > 0.15 ? "bg-yellow-50 border-yellow-200" : "bg-green-50 border-green-200"
                  )}
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-medium capitalize">{feature.feature_name.replace('_', ' ')}</span>
                    <span className={cn("font-bold", getDriftColor(feature.drift_score))}>
                      {(feature.drift_score * 100).toFixed(1)}%
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-sm">
                    <div>
                      <span className="text-muted-foreground">Reference: </span>
                      <span className="font-mono">{feature.reference_mean.toFixed(2)} ± {feature.reference_std.toFixed(2)}</span>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Current: </span>
                      <span className="font-mono">{feature.current_mean.toFixed(2)} ± {feature.current_std.toFixed(2)}</span>
                    </div>
                  </div>
                  <div className="text-xs text-muted-foreground mt-1">
                    Method: {feature.drift_method}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Recommendation */}
          <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
            <div className="flex items-center gap-2 text-blue-700 font-medium mb-1">
              <CheckCircle2 className="w-4 h-4" />
              Recommendation
            </div>
            <p className="text-sm text-blue-600">{driftAnalysis.recommendation}</p>
          </div>
        </div>
      )}
    </div>
  )
}
