import { AppSidebar } from "@/components/layout/app-sidebar"
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar"
import { ThemeToggle } from "@/components/theme-toggle"
import { AppBreadcrumbs } from "@/components/layout/app-breadcrumbs"
import { ActivityFeed } from "@/components/layout/activity-feed"

export default function AppLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <SidebarProvider>
      <div className="relative flex min-h-screen w-full lg:overflow-hidden bg-background">
        
        {/* Universal Noise Overlay for Dashboard */}
        <div className="pointer-events-none fixed inset-0 z-50 h-full w-full opacity-30 mix-blend-overlay dashboard-noise"></div>
        <svg className="hidden">
          <filter id="noiseFilter">
            <feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="4" stitchTiles="stitch" />
          </filter>
        </svg>

        <AppSidebar />
        
        <SidebarInset className="relative flex w-full flex-col bg-background/50 backdrop-blur-2xl">
          {/* Top header glow */}
          <div className="absolute top-0 inset-x-0 h-32 bg-gradient-to-b from-indigo-500/5 to-transparent pointer-events-none" />
          
          <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-2 border-b border-border/20 px-4 bg-background/80 backdrop-blur-md">
            <div className="flex items-center gap-4">
              <SidebarTrigger className="text-muted-foreground hover:text-foreground" />
              <div className="hidden sm:block h-4 w-px bg-border/40" />
              <AppBreadcrumbs />
            </div>
            <div className="flex items-center gap-3">
              <ActivityFeed />
              <ThemeToggle />
            </div>
          </header>
          
          <div className="flex flex-1 flex-col p-4 sm:p-6 overflow-y-auto overflow-x-hidden pt-4 custom-scrollbar">
            {children}
          </div>
        </SidebarInset>
      </div>
    </SidebarProvider>
  )
}
