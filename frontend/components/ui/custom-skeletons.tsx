import { Skeleton } from "@/components/ui/skeleton"
import { cn } from "@/lib/utils"

export function MetricCardSkeleton({ className }: { className?: string }) {
  return (
    <div className={cn("glass-strong rounded-2xl border border-border/30 p-6 shadow-[0_8px_30px_rgb(0,0,0,0.04)]", className)}>
      <div className="flex items-center justify-between mb-4">
        <Skeleton className="h-5 w-24 bg-muted/60" />
        <Skeleton className="h-8 w-8 rounded-xl bg-muted/60" />
      </div>
      <div>
        <Skeleton className="h-10 w-32 mb-2 bg-gradient-to-r from-muted/80 to-muted/40" />
        <Skeleton className="h-4 w-40 bg-muted/60" />
      </div>
    </div>
  )
}

export function ChartSkeleton({ className }: { className?: string }) {
  return (
    <div className={cn("glass-strong rounded-2xl border border-border/30 p-6 flex flex-col items-center justify-center min-h-[300px]", className)}>
      <div className="flex w-full justify-between mb-8">
        <Skeleton className="h-6 w-1/3 bg-muted/60" />
        <Skeleton className="h-8 w-24 rounded-lg bg-muted/60" />
      </div>
      <div className="flex w-full h-[200px] items-end justify-between gap-2 px-2">
        {/* Mocking bars in a chart */}
        {Array.from({ length: 8 }).map((_, i) => (
          <Skeleton 
            key={i} 
            className="w-full bg-primary/10 rounded-t-sm" 
            style={{ height: `${Math.max(20, Math.random() * 100)}%` }} 
          />
        ))}
      </div>
    </div>
  )
}

export function TableSkeleton({ rows = 5, className }: { rows?: number, className?: string }) {
  return (
    <div className={cn("glass-strong rounded-2xl border border-border/30 overflow-hidden", className)}>
      {/* Table Header */}
      <div className="flex items-center gap-4 bg-muted/30 border-b border-border/40 p-4">
        <Skeleton className="h-4 w-12 bg-muted/60" />
        <Skeleton className="h-4 flex-1 bg-muted/60" />
        <Skeleton className="h-4 flex-1 bg-muted/60" />
        <Skeleton className="h-4 w-24 bg-muted/60" />
      </div>
      
      {/* Table Rows */}
      <div className="divide-y divide-border/20">
        {Array.from({ length: rows }).map((_, i) => (
          <div key={i} className="flex items-center gap-4 p-4 hover:bg-muted/10 transition-colors">
            <Skeleton className="h-8 w-8 rounded-full bg-muted/60" />
            <Skeleton className="h-4 flex-1 bg-muted/50" />
            <Skeleton className="h-4 flex-1 bg-muted/50" />
            <Skeleton className="h-6 w-20 rounded-full bg-muted/60" />
          </div>
        ))}
      </div>
    </div>
  )
}

export function DetailedCardSkeleton({ className }: { className?: string }) {
  return (
    <div className={cn("glass-strong rounded-2xl border border-border/30 p-6", className)}>
      <div className="flex items-start justify-between mb-6">
        <div className="flex items-center gap-4">
          <Skeleton className="h-12 w-12 rounded-2xl bg-muted/60" />
          <div className="space-y-2">
            <Skeleton className="h-6 w-48 bg-muted/60" />
            <Skeleton className="h-4 w-32 bg-muted/50" />
          </div>
        </div>
        <Skeleton className="h-6 w-16 rounded-full bg-muted/60" />
      </div>
      
      <div className="space-y-4">
        <Skeleton className="h-4 w-full bg-muted/40" />
        <Skeleton className="h-4 w-5/6 bg-muted/40" />
        <Skeleton className="h-4 w-4/6 bg-muted/40" />
      </div>
      
      <div className="mt-8 flex gap-3">
        <Skeleton className="h-10 w-28 rounded-lg bg-muted/60" />
        <Skeleton className="h-10 w-28 rounded-lg bg-muted/50" />
      </div>
    </div>
  )
}
