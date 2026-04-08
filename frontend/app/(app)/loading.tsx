import { MetricCardSkeleton, ChartSkeleton, DetailedCardSkeleton } from "@/components/ui/custom-skeletons"

export default function AppLoading() {
  return (
    <div className="w-full animate-fade-in-up">
      <div className="w-full max-w-[1600px] mx-auto py-8">
        {/* Header Skeleton */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-6 mb-10">
          <div className="space-y-3">
            <div className="h-10 w-64 bg-muted/60 rounded-xl animate-pulse" />
            <div className="h-5 w-96 bg-muted/40 rounded-lg animate-pulse" />
          </div>
          <div className="flex items-center gap-3">
            <div className="h-10 w-40 bg-muted/60 rounded-xl animate-pulse" />
            <div className="h-10 w-32 bg-muted/60 rounded-xl animate-pulse" />
          </div>
        </div>

        {/* Metrics Skeleton Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <MetricCardSkeleton />
          <MetricCardSkeleton />
          <MetricCardSkeleton />
          <MetricCardSkeleton />
        </div>

        {/* Main Content Area Skeleton */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <ChartSkeleton />
            <DetailedCardSkeleton />
          </div>
          <div className="space-y-6">
            <DetailedCardSkeleton />
            <MetricCardSkeleton />
          </div>
        </div>
      </div>
    </div>
  )
}
