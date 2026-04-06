"use client"

import { useState, useRef } from "react"
import { Upload, FileText, Loader2, AlertCircle, Check } from "lucide-react"
import { api } from "@/lib/api"
import { Button } from "@/components/ui/button"

interface ReferenceDataStepProps {
  modelId: string
  onUploadComplete: () => void
  isDemoMode: boolean
}

interface ColumnInfo {
  name: string
  type: "numeric" | "categorical" | "unknown"
}

export function ReferenceDataStep({
  modelId,
  onUploadComplete,
  isDemoMode,
}: ReferenceDataStepProps) {
  const [file, setFile] = useState<File | null>(null)
  const [uploading, setUploading] = useState(false)
  const [analyzing, setAnalyzing] = useState(false)
  const [columns, setColumns] = useState<ColumnInfo[]>([])
  const [targetColumn, setTargetColumn] = useState<string>("")
  const [uploadComplete, setUploadComplete] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleFileSelect = async (selectedFile: File) => {
    setFile(selectedFile)
    setAnalyzing(true)
    setColumns([])
    
    // Simulate analysis - in real app, this would call backend
    await new Promise(resolve => setTimeout(resolve, 1000))
    
    // Mock column detection
    setColumns([
      { name: "sepal_length", type: "numeric" },
      { name: "sepal_width", type: "numeric" },
      { name: "petal_length", type: "numeric" },
      { name: "petal_width", type: "numeric" },
      { name: "species", type: "categorical" },
    ])
    setTargetColumn("species")
    setAnalyzing(false)
  }

  const handleUpload = async () => {
    if (!file && !isDemoMode) return
    
    setUploading(true)
    
    try {
      if (isDemoMode) {
        // For demo mode, use built-in Iris data
        await api.setModelReferenceData(modelId, targetColumn || undefined)
      } else {
        await api.setModelReferenceData(modelId, targetColumn || undefined)
      }
      setUploadComplete(true)
      onUploadComplete()
    } catch (err) {
      console.error("Upload failed:", err)
    } finally {
      setUploading(false)
    }
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    const droppedFile = e.dataTransfer.files[0]
    if (droppedFile?.name.endsWith(".csv")) {
      handleFileSelect(droppedFile)
    }
  }

  return (
    <div className="space-y-6">
      <div className="text-center">
        <h2 className="text-2xl font-bold">Upload reference data</h2>
        <p className="text-muted-foreground mt-2">
          {isDemoMode
            ? "Setting up demo data with Iris classifier"
            : "Upload your baseline data for drift detection"}
        </p>
      </div>

      {isDemoMode ? (
        <div className="p-8 rounded-xl border bg-green-500/10 border-green-500/30 text-center">
          <Check className="h-12 w-12 mx-auto text-green-500 mb-4" />
          <h3 className="font-semibold text-lg">Using Iris Dataset</h3>
          <p className="text-muted-foreground mt-2">
            We'll use the built-in Iris flower dataset as your reference data.
          </p>
          <Button
            onClick={handleUpload}
            disabled={uploading}
            className="mt-6"
          >
            {uploading && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
            {uploading ? "Setting up..." : "Continue with Demo"}
          </Button>
        </div>
      ) : (
        <>
          <div
            onDrop={handleDrop}
            onDragOver={(e) => e.preventDefault()}
            onClick={() => fileInputRef.current?.click()}
            className="border-2 border-dashed border-border rounded-xl p-12 text-center cursor-pointer hover:border-primary/50 hover:bg-muted/30 transition-colors"
          >
            <Upload className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
            <p className="font-medium">Drop your CSV file here</p>
            <p className="text-sm text-muted-foreground mt-1">
              or click to browse
            </p>
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv"
              className="hidden"
              onChange={(e) => e.target.files?.[0] && handleFileSelect(e.target.files[0])}
            />
          </div>

          {analyzing && (
            <div className="text-center py-8">
              <Loader2 className="h-8 w-8 mx-auto animate-spin text-primary" />
              <p className="mt-2 text-muted-foreground">Analyzing file...</p>
            </div>
          )}

          {columns.length > 0 && !uploadComplete && (
            <div className="p-6 rounded-xl border">
              <h3 className="font-semibold mb-4 flex items-center gap-2">
                <FileText className="h-5 w-5" />
                Detected columns
              </h3>
              
              <div className="space-y-2 mb-4">
                {columns.map((col) => (
                  <div
                    key={col.name}
                    className="flex items-center justify-between p-2 rounded-lg bg-muted/30"
                  >
                    <span className="font-medium">{col.name}</span>
                    <span className="text-sm text-muted-foreground capitalize">
                      {col.type}
                    </span>
                  </div>
                ))}
              </div>

              <div className="mb-4">
                <label className="text-sm font-medium mb-2 block">
                  Target column (optional)
                </label>
                <select
                  value={targetColumn}
                  onChange={(e) => setTargetColumn(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border bg-background"
                >
                  <option value="">None</option>
                  {columns
                    .filter((c) => c.type === "categorical")
                    .map((col) => (
                      <option key={col.name} value={col.name}>
                        {col.name}
                      </option>
                    ))}
                </select>
                <p className="text-xs text-muted-foreground mt-1">
                  Select the ground truth label column if available
                </p>
              </div>

              <Button
                onClick={handleUpload}
                disabled={uploading}
                className="w-full"
              >
                {uploading && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                {uploading ? "Uploading..." : "Upload Reference Data"}
              </Button>
            </div>
          )}

          {uploadComplete && (
            <div className="p-6 rounded-xl border bg-green-500/10 border-green-500/30 text-center">
              <Check className="h-12 w-12 mx-auto text-green-500 mb-4" />
              <h3 className="font-semibold text-lg">Upload Complete!</h3>
              <p className="text-muted-foreground mt-2">
                Your reference data has been uploaded successfully.
              </p>
            </div>
          )}
        </>
      )}
    </div>
  )
}
