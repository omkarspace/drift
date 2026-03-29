"use client"

import { useEffect, useState } from "react"
import { api } from "@/lib/api"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { CheckCircle2, AlertTriangle, XCircle } from "lucide-react"

interface ConfusionMatrixProps {
  title?: string
  modelId?: string
}

interface ConfusionMatrixData {
  actual: number[]
  predicted: number[]
  labels: string[]
  timestamp: string
}

export function ConfusionMatrix({ title = "Confusion Matrix", modelId }: ConfusionMatrixProps) {
  const [data, setData] = useState<ConfusionMatrixData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [matrix, setMatrix] = useState<number[][]>([])
  const [metrics, setMetrics] = useState<{
    accuracy: number | null
    precision: number | null
    recall: number | null
    f1: number | null
  }>({
    accuracy: null,
    precision: null,
    recall: null,
    f1: null
  })

  useEffect(() => {
    async function fetchConfusionMatrixData() {
      if (!modelId) return
      
      setLoading(true)
      setError(null)
      
      try {
        // Fetch prediction data with actual values for confusion matrix
        const predictionData = await api.get(`/model/${modelId}/predictions?limit=1000`)
        
        if (predictionData && predictionData.predictions) {
          const actuals = predictionData.predictions.map((p: any) => p.actual)
          const predicted = predictionData.predictions.map((p: any) => p.prediction)
          
          // Get unique labels
          const allLabels = [...new Set([...actuals, ...predicted])].sort((a, b) => a - b)
          const labels = allLabels.map(String)
          
          setData({
            actual: actuals,
            predicted: predicted,
            labels: labels,
            timestamp: new Date().toISOString()
          })
          
          // Calculate confusion matrix
          const confusionMatrix = calculateConfusionMatrix(actuals, predicted, labels.length)
          setMatrix(confusionMatrix)
          
          // Calculate metrics
          const calculatedMetrics = calculateMetricsFromMatrix(confusionMatrix, labels.length)
          setMetrics(calculatedMetrics)
        }
      } catch (err) {
        setError("Failed to load confusion matrix data")
        console.error("Error fetching confusion matrix data:", err)
      } finally {
        setLoading(false)
      }
    }
    
    fetchConfusionMatrixData()
    
    // Set up polling for updates
    const interval = setInterval(fetchConfusionMatrixData, 30000)
    return () => clearInterval(interval)
  }, [modelId])

  // Calculate confusion matrix from actual and predicted values
  function calculateConfusionMatrix(actual: number[], predicted: number[], numClasses: number): number[][] {
    const matrix: number[][] = Array.from({ length: numClasses }, () => Array(numClasses).fill(0))
    
    for (let i = 0; i < actual.length; i++) {
      const actualIdx = actual[i]
      const predictedIdx = predicted[i]
      
      // Ensure indices are within bounds
      if (actualIdx >= 0 && actualIdx < numClasses && predictedIdx >= 0 && predictedIdx < numClasses) {
        matrix[actualIdx][predictedIdx]++
      }
    }
    
    return matrix
  }

  // Calculate metrics from confusion matrix
  function calculateMetricsFromMatrix(matrix: number[][], numClasses: number) {
    if (numClasses === 0) return { accuracy: null, precision: null, recall: null, f1: null }
    
    // For multi-class, we'll calculate macro-averaged metrics
    let totalCorrect = 0
    let totalSamples = 0
    const precisionPerClass: number[] = []
    const recallPerClass: number[] = []
    
    for (let i = 0; i < numClasses; i++) {
      const truePositives = matrix[i][i]
      const falsePositives = matrix.reduce((sum, row) => sum + row[i], 0) - truePositives
      const falseNegatives = matrix[i].reduce((sum, val) => sum + val, 0) - truePositives
      
      totalCorrect += truePositives
      totalSamples += matrix[i].reduce((sum, val) => sum + val, 0)
      
      // Precision: TP / (TP + FP)
      const precision = (truePositives + falsePositives) > 0 ? truePositives / (truePositives + falsePositives) : 0
      // Recall: TP / (TP + FN)
      const recall = (truePositives + falseNegatives) > 0 ? truePositives / (truePositives + falseNegatives) : 0
      
      precisionPerClass.push(precision)
      recallPerClass.push(recall)
    }
    
    const accuracy = totalSamples > 0 ? totalCorrect / totalSamples : 0
    const precision = precisionPerClass.reduce((sum, val) => sum + val, 0) / numClasses
    const recall = recallPerClass.reduce((sum, val) => sum + val, 0) / numClasses
    const f1 = (precision + recall) > 0 ? 2 * (precision * recall) / (precision + recall) : 0
    
    return {
      accuracy: isNaN(accuracy) ? null : accuracy,
      precision: isNaN(precision) ? null : precision,
      recall: isNaN(recall) ? null : recall,
      f1: isNaN(f1) ? null : f1
    }
  }

  if (loading && !data) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-sm">{title}</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-[200px] w-full flex items-center justify-center">
            <div
              aria-label="Loading"
              role="status"
              style={{ 
                height: 120, 
                width: "60%", 
                borderRadius: 8, 
                background: "linear-gradient(90deg, rgba(255,255,255,0.06), rgba(255,255,255,0.2), rgba(255,255,255,0.06))", 
                backgroundSize: "200% 100%", 
                animation: "skeleton-loading 1.2s linear infinite" 
              }}
            />
          </div>
        </CardContent>
      </Card>
    )
  }

  if (error) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-sm">{title}</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-destructive">{error}</p>
        </CardContent>
      </Card>
    )
  }

  if (!data || matrix.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-sm">{title}</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">No confusion matrix data available</p>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm flex items-center gap-2">
          {title}
          {metrics.accuracy !== null && metrics.accuracy >= 0.85 ? (
            <CheckCircle2 className="h-4 w-4 text-success" aria-label="Good" />
          ) : metrics.accuracy !== null && metrics.accuracy >= 0.7 ? (
            <AlertTriangle className="h-4 w-4 text-warning" aria-label="Warning" />
          ) : (
            <XCircle className="h-4 w-4 text-danger" aria-label="Critical" />
          )}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {/* Confusion Matrix Grid */}
          <div className="overflow-x-auto">
            <table className="w-full text-center text-sm">
              <thead>
                <tr>
                  <th className="px-3 py-2 text-left text-muted-foreground"></th>
                  {data.labels.map((label, idx) => (
                    <th key={idx} className="px-3 py-2">
                      Predicted: {label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {matrix.map((row, rowIdx) => (
                  <tr key={rowIdx} className="border-t">
                    <th className="px-3 py-2 text-left text-muted-foreground font-medium">
                      Actual: {data.labels[rowIdx]}
                    </th>
                    {row.map((val, colIdx) => {
                      const isCorrect = rowIdx === colIdx
                      const maxVal = Math.max(...matrix.flat())
                      const intensity = maxVal > 0 ? val / maxVal : 0
                      
                      return (
                        <td 
                          key={colIdx} 
                          className={`px-3 py-2 border-l border-t ${
                            isCorrect ? 'bg-green-50' : 'bg-red-50'
                          } ${
                            intensity > 0.8 ? 'bg-opacity-60' : 
                            intensity > 0.5 ? 'bg-opacity-40' : 
                            intensity > 0.2 ? 'bg-opacity-20' : 
                            'bg-opacity-10'
                          }`}
                        >
                          {val}
                        </td>
                      )
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          
          {/* Metrics Summary */}
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div className="bg-muted/50 rounded p-3">
              <div className="text-xs text-muted-foreground">Accuracy</div>
              <div className={`text-xl font-medium ${metrics.accuracy !== null && metrics.accuracy >= 0.85 ? 'text-green-600' : metrics.accuracy !== null && metrics.accuracy >= 0.7 ? 'text-yellow-600' : 'text-red-600'}`}>
                {(metrics.accuracy !== null ? (metrics.accuracy * 100).toFixed(1) + '%' : '-')}
              </div>
            </div>
            <div className="bg-muted/50 rounded p-3">
              <div className="text-xs text-muted-foreground">Precision</div>
              <div className={`text-xl font-medium ${metrics.precision !== null && metrics.precision >= 0.8 ? 'text-green-600' : metrics.precision !== null && metrics.precision >= 0.6 ? 'text-yellow-600' : 'text-red-600'}`}>
                {(metrics.precision !== null ? (metrics.precision * 100).toFixed(1) + '%' : '-')}
              </div>
            </div>
            <div className="bg-muted/50 rounded p-3">
              <div className="text-xs text-muted-foreground">Recall</div>
              <div className={`text-xl font-medium ${metrics.recall !== null && metrics.recall >= 0.8 ? 'text-green-600' : metrics.recall !== null && metrics.recall >= 0.6 ? 'text-yellow-600' : 'text-red-600'}`}>
                {(metrics.recall !== null ? (metrics.recall * 100).toFixed(1) + '%' : '-')}
              </div>
            </div>
            <div className="bg-muted/50 rounded p-3">
              <div className="text-xs text-muted-foreground">F1 Score</div>
              <div className={`text-xl font-medium ${metrics.f1 !== null && metrics.f1 >= 0.8 ? 'text-green-600' : metrics.f1 !== null && metrics.f1 >= 0.6 ? 'text-yellow-600' : 'text-red-600'}`}>
                {(metrics.f1 !== null ? (metrics.f1 * 100).toFixed(1) + '%' : '-')}
              </div>
            </div>
          </div>
          
          {/* Last Updated */}
          {data.timestamp && (
            <div className="text-xs text-muted-foreground mt-2">
              Last updated: {new Date(data.timestamp).toLocaleTimeString()}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  )
}