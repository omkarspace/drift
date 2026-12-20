'use client'

import React, { useEffect } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useTheme } from 'next-themes'
import { cn } from '@/lib/utils'
import { useAuthStore } from '@/stores/auth-store'
import { useUIStore } from '@/stores/ui-store'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import {
  BellRing,
  BrainCircuit,
  Database,
  FileCode2,
  FlaskConical,
  Gauge,
  GitCompareArrows,
  HeartPulse,
  Layers,
  LogIn,
  LogOut,
  MessageSquareCode,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Radar,
  ScrollText,
  Search,
  SlidersHorizontal,
  Sun,
} from 'lucide-react'

const NAV_GROUPS = [
  {
    label: 'Observe',
    items: [
      { label: 'Overview', href: '/dashboard', icon: Gauge },
      { label: 'Drift', href: '/drift', icon: GitCompareArrows },
      { label: 'Health', href: '/health', icon: HeartPulse },
      { label: 'Observability', href: '/observability', icon: Radar },
    ],
  },
  {
    label: 'AI & Evals',
    items: [
      { label: 'Models', href: '/models', icon: BrainCircuit },
      { label: 'LLM Traces', href: '/llm', icon: MessageSquareCode },
      { label: 'Evaluations', href: '/eval', icon: FlaskConical },
      { label: 'Prompts', href: '/prompts', icon: FileCode2 },
      { label: 'Datasets', href: '/datasets', icon: Database },
    ],
  },
  {
    label: 'Operations',
    items: [
      { label: 'Alert Rules', href: '/alerts/rules', icon: BellRing },
      { label: 'Audit Log', href: '/audit', icon: ScrollText },
      { label: 'Settings', href: '/settings', icon: SlidersHorizontal },
    ],
  },
] as const

export function DashboardSidebar() {
  const pathname = usePathname()
  const router = useRouter()
  const { resolvedTheme, setTheme } = useTheme()
  const { sidebarOpen, toggleSidebar, activeWorkspaceId } = useUIStore()
  const { user, isAuthenticated, clearSession } = useAuthStore()

  const collapsed = !sidebarOpen

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'b') {
        e.preventDefault()
        toggleSidebar()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [toggleSidebar])

  function handleLogout() {
    clearSession()
    router.push('/login')
  }

  return (
    <aside
      className={cn(
        'fixed left-0 top-0 z-40 flex h-screen flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground transition-[width] duration-200',
        collapsed ? 'w-[68px]' : 'w-[248px]'
      )}
    >
      {/* Brand header */}
      <div className="flex h-14 items-center justify-between border-b border-sidebar-border px-3.5">
        <Link href="/" className="flex items-center gap-2.5 overflow-hidden">
          <span className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-xl bg-sidebar-primary text-sidebar-primary-foreground shadow-sm">
            <Layers className="h-4 w-4" />
          </span>
          {!collapsed && (
            <div className="flex items-center gap-2 truncate">
              <span className="text-sm font-semibold tracking-tight">darpan</span>
              <Badge variant="outline" className="px-1.5 py-0 font-mono text-[9px] uppercase">
                oss
              </Badge>
            </div>
          )}
        </Link>

        {!collapsed && (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={toggleSidebar}
            title="Collapse sidebar (Ctrl+B)"
            className="h-7 w-7 rounded-lg"
          >
            <PanelLeftClose className="h-4 w-4" />
          </Button>
        )}
      </div>

      {/* Quick search trigger */}
      {!collapsed && (
        <div className="px-3 pt-3">
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              window.dispatchEvent(
                new KeyboardEvent('keydown', { key: 'k', metaKey: true, ctrlKey: true })
              )
            }}
            className="h-9 w-full justify-between rounded-xl px-3 text-xs font-normal text-muted-foreground"
          >
            <span className="inline-flex items-center gap-2">
              <Search className="h-3.5 w-3.5" />
              <span>Quick jump...</span>
            </span>
            <kbd className="rounded border border-border bg-muted px-1.5 py-0.5 font-mono text-[10px]">
              ⌘K
            </kbd>
          </Button>
        </div>
      )}

      {/* Navigation groups */}
      <nav className="flex-1 space-y-5 overflow-y-auto px-2.5 py-4">
        {NAV_GROUPS.map((group) => (
          <div key={group.label}>
            {!collapsed && (
              <p className="mb-1.5 px-2.5 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                {group.label}
              </p>
            )}
            <ul className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon
                const isActive =
                  pathname === item.href ||
                  (item.href !== '/dashboard' && pathname?.startsWith(`${item.href}/`))
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      title={collapsed ? item.label : undefined}
                      className={cn(
                        'flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-[13px] font-medium transition-colors',
                        collapsed && 'justify-center px-0',
                        isActive
                          ? 'bg-sidebar-accent text-sidebar-accent-foreground shadow-sm'
                          : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                      )}
                    >
                      <Icon className="h-4 w-4 flex-shrink-0" />
                      {!collapsed && <span className="truncate">{item.label}</span>}
                    </Link>
                  </li>
                )
              })}
            </ul>
          </div>
        ))}
      </nav>

      {/* Expand button when collapsed */}
      {collapsed && (
        <div className="border-t border-sidebar-border p-2">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={toggleSidebar}
            title="Expand sidebar (Ctrl+B)"
            className="w-full rounded-xl"
          >
            <PanelLeftOpen className="h-4 w-4" />
          </Button>
        </div>
      )}

      <Separator className="bg-sidebar-border" />

      {/* Session & Theme Footer */}
      <div className="p-3">
        <div className={cn('flex items-center', collapsed ? 'justify-center' : 'justify-between gap-2')}>
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-secondary font-mono text-xs font-semibold uppercase text-secondary-foreground">
              {user?.username?.[0] ?? (isAuthenticated ? 'U' : 'G')}
            </span>
            {!collapsed && (
              <div className="min-w-0">
                <p className="truncate text-xs font-medium">
                  {user?.username ?? (isAuthenticated ? 'Authenticated' : 'Local Session')}
                </p>
                <p className="truncate font-mono text-[10px] text-muted-foreground">
                  ws:{activeWorkspaceId} · MIT
                </p>
              </div>
            )}
          </div>

          {!collapsed && (
            <div className="flex items-center gap-1">
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}
                title="Toggle theme"
                className="h-7 w-7 rounded-lg"
              >
                <Sun className="h-3.5 w-3.5 rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
                <Moon className="absolute h-3.5 w-3.5 rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
              </Button>
              {isAuthenticated ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={handleLogout}
                  title="Sign out"
                  className="h-7 w-7 rounded-lg hover:text-destructive"
                >
                  <LogOut className="h-3.5 w-3.5" />
                </Button>
              ) : (
                <Button asChild variant="ghost" size="icon" title="Sign in" className="h-7 w-7 rounded-lg">
                  <Link href="/login">
                    <LogIn className="h-3.5 w-3.5" />
                  </Link>
                </Button>
              )}
            </div>
          )}
        </div>
      </div>
    </aside>
  )
}
