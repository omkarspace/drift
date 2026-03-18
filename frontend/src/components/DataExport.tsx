"use client"

import { useState } from "react"
import { Download, FileSpreadsheet, FileText, ChevronDown, Loader2 } from "lucide-react"
import { cn } from "@/lib/utils"

export interface ExportableData {
  name: string
  data: Record<string, unknown>[]
  filename?: string
}

interface DataExportProps {
  data: ExportableData[]
  className?: string
}

type ExportFormat = "csv" | "json"

export function DataExport({ data, className }: DataExportProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [exporting, setExporting] = useState(false)
  const [format, setFormat] = useState<ExportFormat>("csv")

  const exportToCSV = (items: Record<string, unknown>[], filename: string) => {
    if (items.length === 0) return

    const headers = Object.keys(items[0])
    const csvContent = [
      headers.join(","),
      ...items.map(row => 
        headers.map(header => {
          const value = row[header]
          if (value === null || value === undefined) return ""
          if (typeof value === "string" && value.includes(",")) {
            return `"${value}"`
          }
          return String(value)
        }).join(",")
      )
    ].join("\n")

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" })
    const link = document.createElement("a")
    link.href = URL.createObjectURL(blob)
    link.download = `${filename}.csv`
    link.click()
  }

  const exportToJSON = (items: Record<string, unknown>[], filename: string) => {
    const jsonContent = JSON.stringify(items, null, 2)
    const blob = new Blob([jsonContent], { type: "application/json" })
    const link = document.createElement("a")
    link.href = URL.createObjectURL(blob)
    link.download = `${filename}.json`
    link.click()
  }

  const handleExport = async (dataset: ExportableData) => {
    setExporting(true)
    try {
      // Simulate a small delay for UX
      await new Promise(resolve => setTimeout(resolve, 500))
      
      const filename = dataset.filename || dataset.name.toLowerCase().replace(/\s+/g, "-")
      
      if (format === "csv") {
        exportToCSV(dataset.data, filename)
      } else {
        exportToJSON(dataset.data, filename)
      }
    } finally {
      setExporting(false)
      setIsOpen(false)
    }
  }

  return (
    <div className={cn("relative", className)}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        disabled={exporting}
        aria-expanded={isOpen}
        aria-haspopup="listbox"
        aria-label="Export data"
        className={cn(
          "flex items-center gap-2 px-3 py-3 min-h-[44px] text-sm font-medium",
          "bg-card border border-border rounded-lg",
          "hover:bg-muted transition-colors",
          "focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 focus:ring-offset-background",
          exporting && "opacity-50 cursor-not-allowed"
        )}
      >
        {exporting ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <Download className="h-4 w-4" />
        )}
        <span>Export</span>
        <ChevronDown className={cn(
          "h-4 w-4 text-muted-foreground transition-transform",
          isOpen && "rotate-180"
        )} />
      </button>

      {isOpen && (
        <>
          <div 
            className="fixed inset-0 z-40" 
            onClick={() => setIsOpen(false)} 
          />
          <div className={cn(
            "absolute right-0 top-full mt-2 z-50",
            "w-56 bg-card border border-border rounded-lg shadow-lg",
            "overflow-hidden"
          )}>
            {/* Format Selection */}
            <div className="px-3 py-2 border-b">
              <p className="text-xs text-muted-foreground mb-2">Format</p>
              <div className="flex gap-2">
                <button
                  onClick={() => setFormat("csv")}
                  aria-label="Export as CSV"
                  className={cn(
                    "flex-1 flex items-center justify-center gap-1 px-2 py-3 min-h-[44px] text-xs font-medium rounded",
                    format === "csv"
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted text-muted-foreground hover:text-foreground"
                  )}
                >
                  <FileSpreadsheet className="h-3 w-3" />
                  CSV
                </button>
                <button
                  onClick={() => setFormat("json")}
                  aria-label="Export as JSON"
                  className={cn(
                    "flex-1 flex items-center justify-center gap-1 px-2 py-3 min-h-[44px] text-xs font-medium rounded",
                    format === "json"
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted text-muted-foreground hover:text-foreground"
                  )}
                >
                  <FileText className="h-3 w-3" />
                  JSON
                </button>
              </div>
            </div>

            {/* Data Options */}
            <div className="py-1">
              {data.map((dataset, index) => (
                <button
                  key={index}
                  onClick={() => handleExport(dataset)}
                  className={cn(
                    "w-full flex items-center gap-3 px-4 py-3 min-h-[44px] text-sm",
                    "hover:bg-muted transition-colors",
                    "text-foreground"
                  )}
                >
                  {format === "csv" ? (
                    <FileSpreadsheet className="h-4 w-4 text-muted-foreground" />
                  ) : (
                    <FileText className="h-4 w-4 text-muted-foreground" />
                  )}
                  <span>{dataset.name}</span>
                  <span className="ml-auto text-xs text-muted-foreground">
                    {dataset.data.length} rows
                  </span>
                </button>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  )
}

// Sample data for demonstration
export const sampleExportData: ExportableData[] = [
  {
    name: "Metrics History",
    filename: "metrics-history",
    data: [
      { timestamp: "2024-01-01T00:00:00Z", accuracy: 0.92, precision: 0.91, recall: 0.89, f1: 0.90 },
      { timestamp: "2024-01-01T01:00:00Z", accuracy: 0.93, precision: 0.92, recall: 0.90, f1: 0.91 },
      { timestamp: "2024-01-01T02:00:00Z", accuracy: 0.91, precision: 0.90, recall: 0.88, f1: 0.89 },
    ]
  },
  {
    name: "Drift Scores",
    filename: "drift-scores",
    data: [
      { timestamp: "2024-01-01T00:00:00Z", feature: "sepal_length", drift_score: 0.12 },
      { timestamp: "2024-01-01T00:00:00Z", feature: "sepal_width", drift_score: 0.08 },
      { timestamp: "2024-01-01T00:00:00Z", feature: "petal_length", drift_score: 0.15 },
      { timestamp: "2024-01-01T00:00:00Z", feature: "petal_width", drift_score: 0.11 },
    ]
  },
  {
    name: "Predictions Log",
    filename: "predictions-log",
    data: [
      { id: "1", timestamp: "2024-01-01T10:00:00Z", prediction: 0, confidence: 0.95 },
      { id: "2", timestamp: "2024-01-01T10:01:00Z", prediction: 1, confidence: 0.87 },
      { id: "3", timestamp: "2024-01-01T10:02:00Z", prediction: 2, confidence: 0.92 },
    ]
  },
]
