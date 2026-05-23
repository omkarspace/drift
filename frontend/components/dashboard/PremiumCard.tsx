"use client"

import { cn } from "@/lib/utils"
import { LucideIcon } from "lucide-react"

interface PremiumCardProps {
  title: string
  icon: LucideIcon
  children: React.ReactNode
  className?: string
}

export function PremiumCard({ title, icon: Icon, children, className }: PremiumCardProps) {
  return (
    <div className={cn(
      "rounded-xl border bg-card p-6",
      className
    )}>
      <div className="space-y-4">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-muted">
            <Icon className="w-5 h-5 text-muted-foreground" />
          </div>
          <h3 className="text-lg font-semibold">{title}</h3>
        </div>
        {children}
      </div>
    </div>
  )
}