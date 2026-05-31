"use client"

import { MetricCard } from "@/components/dashboard/MetricCard"
import { EmptyState } from "@/components/ui/empty-state"
import { Skeleton } from "@/components/ui/skeleton"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Brain, Zap, Bell, Shield, Activity, Share2, Terminal, Code2 } from "lucide-react"

export default function DesignSystemPage() {
  return (
    <div className="w-full max-w-[1600px] mx-auto py-10 space-y-16">
      <section className="space-y-4">
        <h1 className="text-4xl font-black tracking-tight text-foreground">Design System</h1>
        <p className="text-muted-foreground text-lg max-w-2xl">
          Visual primitives and components for the Drift v2.1 platform. 
          Use these components to maintain consistency and premium aesthetics.
        </p>
      </section>

      {/* Metric Cards */}
      <section className="space-y-6">
        <div className="flex items-center gap-2">
          <Badge variant="outline" className="rounded-full px-4 py-1 text-[10px] font-black uppercase tracking-widest text-primary border-primary/20 bg-primary/5">Primitives</Badge>
          <h2 className="text-xl font-bold">Metric Observatories</h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <MetricCard title="Success Baseline" value={98.2} unit="%" description="Trending +2.4%" />
          <MetricCard title="System Latency" value={42} unit="ms" description="p50 percentile" thresholds={{ warning: 100, critical: 500 }} />
          <MetricCard title="Critical Drift" value={0.72} description="Requires immediate attention" thresholds={{ warning: 0.3, critical: 0.5 }} />
          <MetricCard title="Resource Usage" value={14.2} unit="GB" description="Optimized" inverse thresholds={{ warning: 20, critical: 50 }} />
        </div>
      </section>

      {/* Premium Containers */}
      <section className="space-y-6">
        <div className="flex items-center gap-2">
          <Badge variant="outline" className="rounded-full px-4 py-1 text-[10px] font-black uppercase tracking-widest text-violet-500 border-violet-500/20 bg-violet-500/5">Containers</Badge>
          <h2 className="text-xl font-bold">Glassmorphism Concepts</h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="glass rounded-3xl p-10 relative overflow-hidden">
             <div className="flex items-center gap-3 mb-4">
               <Shield className="w-5 h-5 text-emerald-400" />
               <h3 className="text-xl font-bold text-white">Standard Premium</h3>
             </div>
             <p className="text-sm text-zinc-400 leading-relaxed">
                The standard premium container features subtle borders, backdrop blurs, 
                and soft internal shadows for a high-end feel.
             </p>
          </div>
          <div className="bg-card border rounded-3xl border border-border/40 p-10 relative overflow-hidden group">
            <div className="absolute -top-12 -right-12 w-48 h-48 bg-primary/10 rounded-full blur-3xl group-hover:scale-110 transition-transform" />
            <div className="relative z-10 space-y-4">
               <h3 className="text-2xl font-black">Strong Glass</h3>
               <p className="text-sm text-muted-foreground">High contrast containers for dark mode clarity.</p>
               <Button variant="outline" className="rounded-xl border-border/60 hover:border-primary/40">Interactive Test</Button>
            </div>
          </div>
        </div>
      </section>

      {/* Empty States & Loaders */}
      <section className="space-y-6">
        <div className="flex items-center gap-2">
          <Badge variant="outline" className="rounded-full px-4 py-1 text-[10px] font-black uppercase tracking-widest text-foreground border-border bg-primary/5">States</Badge>
          <h2 className="text-xl font-bold">Feedback & Async States</h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="md:col-span-2">
             <EmptyState 
                title="No Data Detected" 
                description="We haven't received any prediction traffic for this specific slice yet."
                icon={Share2}
                action={{ label: "Connect Source", onClick: () => {} }}
             />
          </div>
          <div className="bg-card border rounded-3xl border border-border/40 p-8 space-y-6">
             <div className="space-y-2">
                <Skeleton className="h-4 w-1/3" />
                <Skeleton className="h-8 w-full" />
             </div>
             <div className="space-y-2">
                <Skeleton className="h-4 w-1/2" />
                <Skeleton className="h-32 w-full" />
             </div>
             <div className="pt-4 flex gap-2">
                <Skeleton className="h-10 w-24 rounded-xl" />
                <Skeleton className="h-10 w-24 rounded-xl" />
             </div>
          </div>
        </div>
      </section>

      {/* Typography & Logic */}
      <section className="space-y-6">
        <div className="flex items-center gap-2">
          <Badge variant="outline" className="rounded-full px-4 py-1 text-[10px] font-black uppercase tracking-widest text-destructive border-destructive/20 bg-destructive/5">Core</Badge>
          <h2 className="text-xl font-bold">Typography & Assets</h2>
        </div>
        <div className="bg-card border rounded-3xl border border-border/40 p-10 overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-border/20">
                <th className="pb-4 text-[10px] uppercase font-black tracking-tighter text-muted-foreground">Style Name</th>
                <th className="pb-4 text-[10px] uppercase font-black tracking-tighter text-muted-foreground">Preview</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/10">
              <tr>
                <td className="py-6 text-sm font-bold">Gradient Text</td>
                <td className="py-6 text-4xl font-black text-foreground">Lexicon Observability</td>
              </tr>
              <tr>
                <td className="py-6 text-sm font-bold">Tracking Tight</td>
                <td className="py-6 text-2xl font-black tracking-tighter">PRECISE METRICS V2.1</td>
              </tr>
              <tr>
                <td className="py-6 text-sm font-bold">Muted Subheader</td>
                <td className="py-6 text-xs font-bold uppercase tracking-widest text-muted-foreground/60">Aggregate Fleet Analysis</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}