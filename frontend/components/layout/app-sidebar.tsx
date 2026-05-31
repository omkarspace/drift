"use client"

import {
  Activity,
  Box,
  BrainCircuit,
  Settings,
  LayoutDashboard,
  LogOut,
  User,
  Sparkles,
  FlaskConical,
  ListChecks,
  FileText,
} from "lucide-react"

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarSeparator,
} from "@/components/ui/sidebar"
import { usePathname } from "next/navigation"
import { cn } from "@/lib/utils"

// Menu items
const navItems = [
  {
    title: "The Mirror",
    url: "/dashboard",
    icon: LayoutDashboard,
    badge: "2.1",
  },
  {
    title: "Reflectors",
    url: "/models",
    icon: Box,
  },
  {
    title: "System Fidelity",
    url: "/health",
    icon: Activity,
  },
  {
    title: "Linguistic Fidelity",
    url: "/llm",
    icon: BrainCircuit,
    glow: true,
  },
  {
    title: "What-If Sandbox",
    url: "/sandbox",
    icon: FlaskConical,
  },
  {
    title: "Eval Suite",
    url: "/eval",
    icon: ListChecks,
    glow: true,
  },
  {
    title: "Prompt Registry",
    url: "/prompts",
    icon: FileText,
  },
]

export function AppSidebar() {
  const pathname = usePathname()

  return (
    <Sidebar variant="inset" collapsible="icon" className="border-r border-border/20 bg-background/50 backdrop-blur-sm">
      <SidebarHeader className="h-16 flex justify-center px-4 border-b border-border/10">
        <div className="flex items-center gap-2.5 overflow-hidden">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-primary shadow-lg shadow-primary/20 animate-gradient">
            <span className="text-sm font-black text-primary-foreground">D</span>
          </div>
          <div className="flex flex-col group-data-[collapsible=icon]:hidden">
            <span className="font-bold text-sm tracking-tight leading-none text-foreground text-foreground">Darpan</span>
            <span className="text-[9px] font-semibold uppercase tracking-widest text-primary mt-0.5">Reflexive v2.1</span>
          </div>
        </div>
      </SidebarHeader>
      
      <SidebarContent className="px-2 pt-4">
        <SidebarGroup>
          <SidebarGroupLabel className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground/50 mb-2">Platform</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu className="gap-1">
              {navItems.map((item) => {
                const isActive = pathname === item.url || pathname?.startsWith(`${item.url}/`)
                return (
                  <SidebarMenuItem key={item.title}>
                    <SidebarMenuButton 
                      asChild 
                      tooltip={item.title}
                      className={cn(
                        "transition-all duration-200 rounded-xl h-10",
                        isActive 
                          ? "bg-primary/10 text-primary hover:bg-primary/15 hover:text-primary/80" 
                          : "text-muted-foreground hover:bg-muted/50 hover:text-foreground"
                      )}
                    >
                      <a href={item.url} className="flex items-center justify-between w-full">
                        <div className="flex items-center gap-3">
                          <item.icon className={cn("h-4 w-4", isActive && "text-primary")} />
                          <span className={cn("font-medium text-sm", isActive && "font-bold")}>{item.title}</span>
                        </div>
                        {item.badge && (
                          <span className="hidden group-data-[collapsible=icon]:hidden md:inline-flex items-center rounded-full bg-primary/10 px-1.5 py-0.5 text-[8px] font-bold uppercase tracking-wider text-primary border border-primary/20">
                            {item.badge}
                          </span>
                        )}
                        {item.glow && !item.badge && (
                          <span className="hidden group-data-[collapsible=icon]:hidden md:inline-flex items-center gap-1 rounded-full bg-primary/10 px-1.5 py-0.5 text-[8px] font-bold uppercase tracking-wider text-primary border border-primary/20 animate-pulse">
                            <Sparkles className="h-2 w-2" /> New
                          </span>
                        )}
                      </a>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                )
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarGroup className="mt-4">
          <SidebarGroupLabel className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground/50 mb-2">Management</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton asChild tooltip="Settings" className="rounded-xl text-muted-foreground hover:bg-muted/50 hover:text-foreground h-10">
                  <a href="/settings" className="flex items-center gap-3">
                    <Settings className="h-4 w-4" />
                    <span className="font-medium text-sm">Settings</span>
                  </a>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="p-4 border-t border-border/10">
        <SidebarMenu className="gap-1">
          <SidebarMenuItem>
            <SidebarMenuButton asChild tooltip="Identity" className="rounded-xl text-muted-foreground hover:bg-muted/50 hover:text-foreground h-10">
              <a href="#" className="flex items-center gap-3">
                <User className="h-4 w-4" />
                <span className="font-medium text-sm">Identity</span>
              </a>
            </SidebarMenuButton>
          </SidebarMenuItem>
          <SidebarMenuItem>
            <SidebarMenuButton asChild tooltip="Logout" className="rounded-xl text-muted-foreground hover:bg-destructive/10 hover:text-destructive h-10 group">
              <a href="/" className="flex items-center gap-3">
                <LogOut className="h-4 w-4 group-hover:text-destructive transition-colors" />
                <span className="font-medium text-sm">Logout</span>
              </a>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  )
}
