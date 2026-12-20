'use client'

import { ReactNode } from 'react'
import { DashboardSidebar } from '@/components/dashboard/sidebar'
import { useUIStore } from '@/stores/ui-store'
import { cn } from '@/lib/utils'

export function DashboardLayout({ children }: { children: ReactNode }) {
  const sidebarOpen = useUIStore((s) => s.sidebarOpen)

  return (
    <div className="min-h-screen bg-background text-foreground">
      <DashboardSidebar />
      <main
        className={cn(
          'min-h-screen transition-[margin] duration-200',
          sidebarOpen ? 'ml-[248px]' : 'ml-[68px]'
        )}
      >
        <div className="mx-auto max-w-7xl px-6 py-7">{children}</div>
      </main>
    </div>
  )
}
