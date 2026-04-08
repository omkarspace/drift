import { AppSidebar } from "@/components/layout/app-sidebar"
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar"
import { ThemeToggle } from "@/components/theme-toggle"
import { Bell } from "lucide-react"
import { AppBreadcrumbs } from "@/components/layout/app-breadcrumbs"
import { ActivityFeed } from "@/components/layout/activity-feed"

export default function AppLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset>
        <header className="flex h-16 shrink-0 items-center justify-between gap-2 border-b px-4">
          <div className="flex items-center gap-4">
            <SidebarTrigger />
            <AppBreadcrumbs />
          </div>
          <div className="flex items-center gap-4">
            <ActivityFeed />
            <ThemeToggle />
          </div>
        </header>
        <div className="flex flex-1 flex-col p-4">
          {children}
        </div>
      </SidebarInset>
    </SidebarProvider>
  )
}
