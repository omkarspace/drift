"use client"

import { useState, useEffect } from "react"
import { cn } from "@/lib/utils"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import { Info, Maximize2, RefreshCw, Target, Zap } from "lucide-react"

interface ConfusionMatrixProps {
  title?: string
  modelId?: string
}

interface MatrixCell {
  actual: string
  predicted: string
  count: number
  percentage: number
}

const labels = ["Setosa", "Versicolor", "Virginica"]
const mockData: MatrixCell[] = [
  { actual: "Setosa", predicted: "Setosa", count: 48, percentage: 0.96 },
  { actual: "Setosa", predicted: "Versicolor", count: 2, percentage: 0.04 },
  { actual: "Setosa", predicted: "Virginica", count: 0, percentage: 0 },
  { actual: "Versicolor", predicted: "Setosa", count: 0, percentage: 0 },
  { actual: "Versicolor", predicted: "Versicolor", count: 45, percentage: 0.90 },
  { actual: "Versicolor", predicted: "Virginica", count: 5, percentage: 0.10 },
  { actual: "Virginica", predicted: "Setosa", count: 0, percentage: 0 },
  { actual: "Virginica", predicted: "Versicolor", count: 3, percentage: 0.06 },
  { actual: "Virginica", predicted: "Virginica", count: 47, percentage: 0.94 },
]

export function ConfusionMatrix({ title = "Classification Performance", modelId }: ConfusionMatrixProps) {
  const [loading, setLoading] = useState(true)
  const [hoveredCell, setHoveredCell] = useState<string | null>(null)

  useEffect(() => {
    const timer = setTimeout(() => setLoading(false), 1000)
    return () => clearTimeout(timer)
  }, [])

  const getCellColor = (percentage: number, isDiagonal: boolean) => {
    if (isDiagonal) {
      return `rgba(16, 185, 129, ${0.1 + percentage * 0.8})` // Emerald theme
    }
    return `rgba(244, 63, 94, ${percentage * 0.8})` // Rose theme for errors
  }

  if (loading) {
    return (
      <Card className="bg-card border bg-card border h-full">
        <CardHeader className="pb-4">
          <div className="space-y-3">
            <div className="h-6 w-48 bg-muted/20 animate-pulse rounded-lg" />
            <div className="flex gap-2">
              <div className="h-5 w-20 bg-muted/20 animate-pulse rounded-md" />
              <div className="h-5 w-20 bg-muted/20 animate-pulse rounded-md" />
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-3 gap-3 aspect-square max-w-[400px] mx-auto">
            {Array.from({ length: 9 }).map((_, i) => (
              <div key={i} className="bg-muted/10 animate-pulse rounded-2xl" />
            ))}
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card className="bg-card border bg-card border overflow-hidden h-full group/matrix">
      <CardHeader className="pb-6 flex flex-col sm:flex-row items-start sm:items-center justify-between space-y-4 sm:space-y-0">
        <div className="space-y-2">
          <CardTitle className="text-xl font-black tracking-tighter text-foreground uppercase">{title}</CardTitle>
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-1.5 px-2 py-1 rounded-md bg-secondary border border-border text-[10px] font-bold text-foreground uppercase tracking-widest">
              <Target className="h-3 w-3" />
              Accuracy: 0.94
            </div>
            <div className="flex items-center gap-1.5 px-2 py-1 rounded-md bg-muted border border-border text-[10px] font-bold text-muted-foreground uppercase tracking-widest">
              <Zap className="h-3 w-3" />
              Macro F1: 0.93
            </div>
          </div>
        </div>
        <div className="flex gap-2">
           <button className="p-2.5 hover:bg-muted/50 rounded-xl transition-all border border-transparent hover:border-border/30 active:scale-95"><RefreshCw className="h-4 w-4 text-muted-foreground" /></button>
           <button className="p-2.5 hover:bg-muted/50 rounded-xl transition-all border border-transparent hover:border-border/30 active:scale-95"><Maximize2 className="h-4 w-4 text-muted-foreground" /></button>
        </div>
      </CardHeader>
      <CardContent className="pt-2">
        <div className="relative max-w-[500px] mx-auto">
          {/* Predicted Label Header */}
          <div className="absolute -top-8 left-[100px] right-0 text-center text-[9px] font-black uppercase tracking-[0.3em] text-muted-foreground/30">
            Predicted Class
          </div>
          
          {/* Key */}
          <div className="absolute -left-12 top-1/2 -rotate-90 text-[9px] font-black uppercase tracking-[0.3em] text-muted-foreground/30 whitespace-nowrap">
            Actual Class
          </div>

          <div className="grid grid-cols-[100px_1fr] gap-6">
            {/* Row Labels and Matrix */}
            <div className="flex flex-col justify-around py-4">
              {labels.map(label => (
                <div key={label} className="text-xs font-bold text-muted-foreground/60 text-right pr-4 truncate uppercase tracking-tighter">
                  {label}
                </div>
              ))}
            </div>
            
            <div className="grid grid-cols-3 gap-3 aspect-square">
              {labels.map((actual, rowIndex) => (
                labels.map((predicted, colIndex) => {
                  const cell = mockData.find(d => d.actual === actual && d.predicted === predicted) || { count: 0, percentage: 0 }
                  const isDiagonal = rowIndex === colIndex
                  const cellId = `${rowIndex}-${colIndex}`
                  
                  // Premium Emerald/Cyan for success, specialized Slate/Rose for errors
                  const baseHsl = isDiagonal ? "160 84% 39%" : "343 82% 58%"
                  const opacity = 0.05 + cell.percentage * 0.8
                  
                  return (
                    <TooltipProvider key={cellId}>
                      <Tooltip delayDuration={0}>
                        <TooltipTrigger asChild>
                          <div 
                            className={cn(
                              "relative group rounded-[1.25rem] flex items-center justify-center transition-all duration-500 cursor-crosshair overflow-hidden",
                              "border border-border",
                              hoveredCell === cellId ? "scale-105 z-10 shadow-[0_0_30px_rgba(16,185,129,0.15)] ring-2 ring-emerald-500/20" : "scale-100",
                              !isDiagonal && cell.count > 0 && hoveredCell === cellId ? "shadow-[0_0_30px_rgba(244,63,94,0.15)] ring-2 ring-rose-500/20" : ""
                            )}
                            style={{ 
                              backgroundColor: `hsla(${baseHsl} / ${opacity})`,
                              backgroundImage: isDiagonal ? `radial-gradient(circle at center, hsla(160 84% 60% / 0.2), transparent)` : ""
                            }}
                            onMouseEnter={() => setHoveredCell(cellId)}
                            onMouseLeave={() => setHoveredCell(null)}
                          >
                            <span className={cn(
                              "text-2xl font-black tracking-tighter transition-all duration-300",
                              cell.percentage > 0.4 ? "text-primary-foreground scale-110" : "text-foreground/40",
                              hoveredCell === cellId && "scale-125"
                            )}>
                              {cell.count}
                            </span>
                            
                            {cell.percentage > 0.05 && (
                              <div className={cn(
                                "absolute bottom-2 right-3 text-[10px] font-black tracking-tighter opacity-40 transition-opacity",
                                hoveredCell === cellId && "opacity-80"
                              )}>
                                {(cell.percentage * 100).toFixed(0)}%
                              </div>
                            )}

                            {/* Decorative Corner Glow */}
                            <div className={cn(
                              "absolute -top-4 -right-4 w-12 h-12 rounded-full blur-2xl transition-all duration-500",
                              isDiagonal ? "bg-primary/20" : "bg-rose-400/20",
                              hoveredCell === cellId ? "opacity-100 scale-150" : "opacity-0"
                            )} />
                          </div>
                        </TooltipTrigger>
                        <TooltipContent className="bg-card border bg-card border border-border/40 p-5 shadow-2xl animate-scale-in" sideOffset={12}>
                          <div className="space-y-3 min-w-[200px]">
                            <div className="flex items-center gap-2 pb-2 border-b border-border/10">
                              <div className={cn("w-2 h-2 rounded-full", isDiagonal ? "bg-primary shadow-[0_0_8px_#10b981]" : "bg-destructive shadow-[0_0_8px_#f43f5e]")} />
                              <p className="text-[10px] text-muted-foreground uppercase font-black tracking-[0.2em]">Diagnostic Data</p>
                            </div>
                            
                            <div className="grid grid-cols-2 gap-x-8 gap-y-2">
                              <div>
                                <p className="text-[10px] text-muted-foreground/50 uppercase font-black">Actual</p>
                                <p className="text-sm font-bold text-foreground">{actual}</p>
                              </div>
                              <div className="text-right">
                                <p className="text-[10px] text-muted-foreground/50 uppercase font-black">Predicted</p>
                                <p className={cn("text-sm font-bold", isDiagonal ? "text-foreground" : "text-destructive")}>{predicted}</p>
                              </div>
                            </div>

                            <div className="pt-3 border-t border-border/10">
                              <div className="flex items-center justify-between">
                                <span className="text-xs font-bold text-muted-foreground">Sample Count</span>
                                <span className="text-lg font-black tracking-tighter text-primary">{cell.count}</span>
                              </div>
                              <div className="w-full bg-muted/50 h-1.5 rounded-full mt-2 overflow-hidden">
                                <div 
                                  className={cn("h-full rounded-full transition-all duration-1000", isDiagonal ? "bg-primary" : "bg-destructive")}
                                  style={{ width: `${cell.percentage * 100}%` }}
                                />
                              </div>
                            </div>
                          </div>
                        </TooltipContent>
                      </Tooltip>
                    </TooltipProvider>
                  )
                })
              ))}
            </div>
          </div>

          {/* Column Labels */}
          <div className="grid grid-cols-[100px_1fr] gap-6 mt-4">
            <div />
            <div className="grid grid-cols-3 gap-3">
              {labels.map(label => (
                <div key={label} className="text-[9px] font-black text-muted-foreground/40 text-center truncate px-1 uppercase tracking-widest">
                  {label}
                </div>
              ))}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}