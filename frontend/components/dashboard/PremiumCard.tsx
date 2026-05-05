"use client"

import { cn } from "@/lib/utils"
import { LucideIcon } from "lucide-react"

interface PremiumCardProps {
  title: string
  icon: LucideIcon
  gradient: "blue" | "purple" | "green" | "orange"
  children: React.ReactNode
  className?: string
}

const gradientClasses = {
  blue: "from-blue-500/20 via-cyan-500/10 to-blue-600/20",
  purple: "from-purple-500/20 via-pink-500/10 to-purple-600/20",
  green: "from-green-500/20 via-emerald-500/10 to-green-600/20",
  orange: "from-orange-500/20 via-yellow-500/10 to-orange-600/20",
}

export function PremiumCard({ title, icon: Icon, gradient, children, className }: PremiumCardProps) {
  return (
    <div className={cn(
      "glass rounded-3xl border border-border/40 p-8 relative overflow-hidden group",
      className
    )}>
      <div className={cn(
        "absolute -top-12 -right-12 w-32 h-32 bg-gradient-to-br rounded-full blur-2xl group-hover:scale-110 transition-transform opacity-60",
        gradientClasses[gradient]
      )} />
      <div className="relative z-10 space-y-4">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-primary/10 border border-primary/20">
            <Icon className="w-5 h-5 text-primary" />
          </div>
          <h3 className="text-xl font-bold">{title}</h3>
        </div>
        {children}
      </div>
    </div>
  )
}