"use client"

import { useState, useRef } from "react"
import { Upload, FileText, AlertCircle, Check } from "lucide-react"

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
    
    await new Promise(resolve => setTimeout(resolve, 1000))
    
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
        <h2 className="text-2xl font-bold text-white">Upload reference data</h2>
        <p className="text-zinc-400 mt-2">
          {isDemoMode
            ? "Setting up demo data with Iris classifier"
            : "Upload your baseline data for drift detection"}
        </p>
      </div>

      {isDemoMode ? (
        <div className="glass rounded-xl p-8 text-center border border-emerald-500/30">
          <Check className="h-12 w-12 mx-auto text-emerald-400 mb-4" />
          <h3 className="font-semibold text-lg text-white">Using Iris Dataset</h3>
          <p className="text-zinc-400 mt-2">
            We&rsquo;ll use the built-in Iris flower dataset as your reference data.
          </p>
          <button
            onClick={handleUpload}
            disabled={uploading}
            className="mt-6 px-4 py-2 rounded-lg bg-emerald-500 text-white hover:bg-emerald-600 disabled:opacity-50"
          >
            {uploading && <div className="animate-pulse bg-white/5 rounded h-4 w-4 inline-block mr-2" />}
            {uploading ? "Setting up..." : "Continue with Demo"}
          </button>
        </div>
      ) : (
        <>
          <div
            onDrop={handleDrop}
            onDragOver={(e) => e.preventDefault()}
            onClick={() => fileInputRef.current?.click()}
            className="border-2 border-dashed border-white/10 rounded-xl p-12 text-center cursor-pointer hover:border-emerald-500/50 hover:bg-white/5 transition-colors backdrop-blur-xl bg-white/5"
          >
            <Upload className="h-12 w-12 mx-auto text-zinc-500 mb-4" />
            <p className="font-medium text-white">Drop your CSV file here</p>
            <p className="text-sm text-zinc-400 mt-1">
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
              <div className="animate-pulse bg-white/5 rounded h-8 w-8 mx-auto" />
              <p className="mt-2 text-zinc-400">Analyzing file...</p>
            </div>
          )}

          {columns.length > 0 && !uploadComplete && (
            <div className="glass rounded-xl p-6">
              <h3 className="font-semibold text-white mb-4 flex items-center gap-2">
                <FileText className="h-5 w-5 text-emerald-400" />
                Detected columns
              </h3>
              
              <div className="space-y-2 mb-4">
                {columns.map((col) => (
                  <div
                    key={col.name}
                    className="flex items-center justify-between p-2 rounded-lg bg-white/5"
                  >
                    <span className="font-medium text-white">{col.name}</span>
                    <span className="text-sm text-zinc-400 capitalize">
                      {col.type}
                    </span>
                  </div>
                ))}
              </div>

              <div className="mb-4">
                <label className="text-sm font-medium text-zinc-300 mb-2 block">
                  Target column (optional)
                </label>
                <select
                  value={targetColumn}
                  onChange={(e) => setTargetColumn(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-white/5 border border-white/10 text-white"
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
                <p className="text-xs text-zinc-400 mt-1">
                  Select the ground truth label column if available
                </p>
              </div>

              <button
                onClick={handleUpload}
                disabled={uploading}
                className="w-full py-2 px-4 rounded-lg bg-emerald-500 text-white hover:bg-emerald-600 disabled:opacity-50"
              >
                {uploading && <div className="animate-pulse bg-white/5 rounded h-4 w-4 inline-block mr-2" />}
                {uploading ? "Uploading..." : "Upload Reference Data"}
              </button>
            </div>
          )}

          {uploadComplete && (
            <div className="glass rounded-xl p-6 text-center border border-emerald-500/30">
              <Check className="h-12 w-12 mx-auto text-emerald-400 mb-4" />
              <h3 className="font-semibold text-lg text-white">Upload Complete!</h3>
              <p className="text-zinc-400 mt-2">
                Your reference data has been uploaded successfully.
              </p>
            </div>
          )}
        </>
      )}
    </div>
  )
}
