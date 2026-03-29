"use client"

import { useEffect, useState } from "react"
import { 
  Users, 
  AlertCircle, 
  CheckCircle2, 
  XCircle,
  TrendingUp,
  BarChart3,
  Filter,
  Loader2
} from "lucide-react"
import { cn } from "@/lib/utils"
import { api, SliceMetricResponse } from "@/lib/api"

// Slice metric data from the backend
export interface SliceMetricData {
  slice_name: string
  slice_value: string
  model_version: string
  accuracy: number | null
  precision: number | null
  recall: number | null
  f1: number | null
  tpr: number | null  // True Positive Rate
  fpr: number | null  // False Positive Rate
  sample_size: number
  drift_score: number | null
  calculated_at: string | null
}

// Sample data for demonstration
const sampleSliceData: SliceMetricData[] = [
  {
    slice_name: "region",
    slice_value: "US",
    model_version: "1.0.0",
    accuracy: 0.92,
    precision: 0.90,
    recall: 0.91,
    f1: 0.905,
    tpr: 0.91,
    fpr: 0.05,
    sample_size: 1250,
    drift_score: 0.08,
    calculated_at: new Date().toISOString(),
  },
  {
    slice_name: "region",
    slice_value: "EU",
    model_version: "1.0.0",
    accuracy: 0.89,
    precision: 0.87,
    recall: 0.88,
    f1: 0.875,
    tpr: 0.88,
    fpr: 0.07,
    sample_size: 980,
    drift_score: 0.12,
    calculated_at: new Date().toISOString(),
  },
  {
    slice_name: "region",
    slice_value: "APAC",
    model_version: "1.0.0",
    accuracy: 0.85,
    precision: 0.82,
    recall: 0.84,
    f1: 0.83,
    tpr: 0.84,
    fpr: 0.10,
    sample_size: 720,
    drift_score: 0.18,
    calculated_at: new Date().toISOString(),
  },
  {
    slice_name: "user_type",
    slice_value: "premium",
    model_version: "1.0.0",
    accuracy: 0.94,
    precision: 0.93,
    recall: 0.92,
    f1: 0.925,
    tpr: 0.92,
    fpr: 0.03,
    sample_size: 1500,
    drift_score: 0.05,
    calculated_at: new Date().toISOString(),
  },
  {
    slice_name: "user_type",
    slice_value: "standard",
    model_version: "1.0.0",
    accuracy: 0.88,
    precision: 0.86,
    recall: 0.87,
    f1: 0.865,
    tpr: 0.87,
    fpr: 0.08,
    sample_size: 2100,
    drift_score: 0.15,
    calculated_at: new Date().toISOString(),
  },
  {
    slice_name: "user_type",
    slice_value: "trial",
    model_version: "1.0.0",
    accuracy: 0.82,
    precision: 0.79,
    recall: 0.81,
    f1: 0.80,
    tpr: 0.81,
    fpr: 0.12,
    sample_size: 450,
    drift_score: 0.25,
    calculated_at: new Date().toISOString(),
  },
]

interface SliceDashboardProps {
  className?: string
  timeRange?: string
}

export function SliceDashboard({ className, timeRange = "24h" }: SliceDashboardProps) {
  const [sliceData, setSliceData] = useState<SliceMetricData[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedSlice, setSelectedSlice] = useState<string | null>(null)
  const [fairnessThreshold, setFairnessThreshold] = useState(0.10) // 10% difference threshold

  useEffect(() => {
    // Fetch slice data from API
    async function fetchSliceData() {
      setLoading(true)
      try {
        // Try to fetch from API
        const data = await api.getSliceMetrics()
        
        if (data && data.length > 0) {
          // Transform API response to match our interface
          setSliceData(data.map((item: SliceMetricResponse) => ({
            slice_name: item.slice_name,
            slice_value: item.slice_value,
            model_version: item.model_version,
            accuracy: item.accuracy,
            precision: item.precision,
            recall: item.recall,
            f1: item.f1,
            tpr: item.tpr,
            fpr: item.fpr,
            sample_size: item.sample_size,
            drift_score: item.drift_score,
            calculated_at: item.calculated_at,
          })))
        } else {
          // Fall back to sample data if API returns empty
          setSliceData(sampleSliceData)
        }
      } catch (error) {
        console.error("Failed to fetch slice data, using sample data:", error)
        // Fall back to sample data on error
        setSliceData(sampleSliceData)
      } finally {
        setLoading(false)
      }
    }
    fetchSliceData()
  }, [timeRange])

  // Group data by slice_name
  const groupedSlices = sliceData.reduce((acc, item) => {
    if (!acc[item.slice_name]) {
      acc[item.slice_name] = []
    }
    acc[item.slice_name].push(item)
    return acc
  }, {} as Record<string, SliceMetricData[]>)

  // Calculate fairness metrics (TPR gap between segments)
  const calculateFairnessGap = (slices: SliceMetricData[]): number => {
    const tprs = slices.map(s => s.tpr).filter(t => t !== null) as number[]
    if (tprs.length < 2) return 0
    const max = Math.max(...tprs)
    const min = Math.min(...tprs)
    return max - min
  }

  // Check if fairness threshold is breached
  const isFairnessBreached = (gap: number) => gap > fairnessThreshold

  // Get status color
  const getStatusColor = (value: number | null, threshold: number = 0.7) => {
    if (value === null) return "text-gray-500"
    if (value >= threshold) return "text-green-500"
    if (value >= threshold * 0.9) return "text-yellow-500"
    return "text-red-500"
  }

  // Get status icon
  const getStatusIcon = (value: number | null, threshold: number = 0.7) => {
    if (value === null) return <XCircle className="w-4 h-4 text-gray-500" />
    if (value >= threshold) return <CheckCircle2 className="w-4 h-4 text-green-500" />
    if (value >= threshold * 0.9) return <AlertCircle className="w-4 h-4 text-yellow-500" />
    return <XCircle className="w-4 h-4 text-red-500" />
  }

  if (loading) {
    return (
      <div className={cn("flex items-center justify-center p-8", className)}>
        <div
          aria-label="Loading"
          role="status"
          style={{ height: 120, width: "60%", borderRadius: 8, background: "linear-gradient(90deg, rgba(255,255,255,0.06), rgba(255,255,255,0.2), rgba(255,255,255,0.06))", backgroundSize: "200% 100%", animation: "skeleton-loading 1.2s linear infinite" }}
        />
      </div>
    )
  }

  return (
    <div className={cn("space-y-6", className)}>
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Users className="w-5 h-5" />
          <h2 className="text-lg font-semibold">Slice & Fairness Monitoring</h2>
        </div>
        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-muted-foreground" />
          <select 
            aria-label="Fairness threshold"
            className="text-sm border rounded px-3 py-2 min-h-[44px] bg-background"
            value={fairnessThreshold}
            onChange={(e) => setFairnessThreshold(Number(e.target.value))}
          >
            <option value={0.05}>5% threshold</option>
            <option value={0.10}>10% threshold</option>
            <option value={0.15}>15% threshold</option>
            <option value={0.20}>20% threshold</option>
          </select>
        </div>
      </div>

      {/* Fairness Alerts */}
      {Object.entries(groupedSlices).map(([sliceName, slices]) => {
        const gap = calculateFairnessGap(slices)
        const breached = isFairnessBreached(gap)
        
        if (breached) {
          return (
            <div key={sliceName} className="bg-red-50 border border-red-200 rounded-lg p-4">
              <div className="flex items-center gap-2 text-red-700">
                <AlertCircle className="w-5 h-5" />
                <span className="font-medium">
                  Fairness Alert: {sliceName}
                </span>
              </div>
              <p className="text-sm text-red-600 mt-1">
                TPR gap of {(gap * 100).toFixed(1)}% exceeds threshold of {(fairnessThreshold * 100).toFixed(0)}%
              </p>
            </div>
          )
        }
        return null
      })}

      {/* Slice Groups */}
      <div className="grid gap-6">
        {Object.entries(groupedSlices).map(([sliceName, slices]) => (
          <div key={sliceName} className="border rounded-lg overflow-hidden">
            {/* Slice Header */}
            <div className="bg-muted/50 px-4 py-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <BarChart3 className="w-4 h-4" />
                <span className="font-medium capitalize">{sliceName}</span>
              </div>
              <div className="flex items-center gap-4 text-sm">
                <span className="text-muted-foreground">
                  {slices.length} segments
                </span>
                {(() => {
                  const gap = calculateFairnessGap(slices)
                  return (
                    <span className={cn(
                      "flex items-center gap-1",
                      isFairnessBreached(gap) ? "text-red-500" : "text-green-500"
                    )}>
                      {isFairnessBreached(gap) ? <AlertCircle className="w-4 h-4" /> : <CheckCircle2 className="w-4 h-4" />}
                      TPR Gap: {(gap * 100).toFixed(1)}%
                    </span>
                  )
                })()}
              </div>
            </div>

            {/* Slice Table */}
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b text-left text-sm text-muted-foreground">
                    <th className="px-4 py-3">Segment</th>
                    <th className="px-4 py-3">Samples</th>
                    <th className="px-4 py-3">Accuracy</th>
                    <th className="px-4 py-3">Precision</th>
                    <th className="px-4 py-3">Recall</th>
                    <th className="px-4 py-3">F1</th>
                    <th className="px-4 py-3">TPR</th>
                    <th className="px-4 py-3">FPR</th>
                    <th className="px-4 py-3">Drift</th>
                  </tr>
                </thead>
                <tbody>
                  {slices.map((slice, idx) => (
                    <tr 
                      key={idx} 
                      className="border-b hover:bg-muted/30 cursor-pointer"
                      onClick={() => setSelectedSlice(selectedSlice === slice.slice_value ? null : slice.slice_value)}
                    >
                      <td className="px-4 py-3 font-medium">
                        <div className="flex items-center gap-2">
                          {getStatusIcon(slice.accuracy, 0.85)}
                          {slice.slice_value}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">
                        {slice.sample_size.toLocaleString()}
                      </td>
                      <td className={cn("px-4 py-3 font-medium", getStatusColor(slice.accuracy, 0.85))}>
                        {slice.accuracy !== null ? (slice.accuracy * 100).toFixed(1) + '%' : '-'}
                      </td>
                      <td className={cn("px-4 py-3", getStatusColor(slice.precision, 0.80))}>
                        {slice.precision !== null ? (slice.precision * 100).toFixed(1) + '%' : '-'}
                      </td>
                      <td className={cn("px-4 py-3", getStatusColor(slice.recall, 0.80))}>
                        {slice.recall !== null ? (slice.recall * 100).toFixed(1) + '%' : '-'}
                      </td>
                      <td className={cn("px-4 py-3", getStatusColor(slice.f1, 0.80))}>
                        {slice.f1 !== null ? (slice.f1 * 100).toFixed(1) + '%' : '-'}
                      </td>
                      <td className={cn("px-4 py-3 font-medium", getStatusColor(slice.tpr, 0.85))}>
                        {slice.tpr !== null ? (slice.tpr * 100).toFixed(1) + '%' : '-'}
                      </td>
                      <td className={cn("px-4 py-3", slice.fpr !== null && slice.fpr > 0.10 ? "text-red-500" : "text-green-500")}>
                        {slice.fpr !== null ? (slice.fpr * 100).toFixed(1) + '%' : '-'}
                      </td>
                      <td className={cn("px-4 py-3", slice.drift_score !== null && slice.drift_score > 0.20 ? "text-red-500" : slice.drift_score !== null && slice.drift_score > 0.10 ? "text-yellow-500" : "text-green-500")}>
                        {slice.drift_score !== null ? (slice.drift_score * 100).toFixed(1) + '%' : '-'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ))}
      </div>

      {/* Selected Slice Detail */}
      {selectedSlice && (
        <div className="border rounded-lg p-4">
          <h3 className="font-medium mb-4 flex items-center gap-2">
            <TrendingUp className="w-4 h-4" />
            Detailed Analysis: {selectedSlice}
          </h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-muted/30 rounded p-3">
              <div className="text-sm text-muted-foreground">Sample Size</div>
              <div className="text-2xl font-bold">
                {sliceData.find(s => s.slice_value === selectedSlice)?.sample_size.toLocaleString()}
              </div>
            </div>
            <div className="bg-muted/30 rounded p-3">
              <div className="text-sm text-muted-foreground">TPR</div>
              <div className="text-2xl font-bold text-green-600">
                {((sliceData.find(s => s.slice_value === selectedSlice)?.tpr || 0) * 100).toFixed(1)}%
              </div>
            </div>
            <div className="bg-muted/30 rounded p-3">
              <div className="text-sm text-muted-foreground">FPR</div>
              <div className="text-2xl font-bold">
                {((sliceData.find(s => s.slice_value === selectedSlice)?.fpr || 0) * 100).toFixed(1)}%
              </div>
            </div>
            <div className="bg-muted/30 rounded p-3">
              <div className="text-sm text-muted-foreground">Drift Score</div>
              <div className="text-2xl font-bold">
                {((sliceData.find(s => s.slice_value === selectedSlice)?.drift_score || 0) * 100).toFixed(1)}%
              </div>
            </div>
          </div>
        </div>
      )}

      {sliceData.length === 0 && (
        <div className="text-center py-8 text-muted-foreground">
          No slice data available. Configure slice tracking in your model.
        </div>
      )}
    </div>
  )
}
