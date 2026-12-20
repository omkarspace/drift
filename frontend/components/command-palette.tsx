"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { Search, Command, X, ChevronRight, Activity, Brain, AlertTriangle, Settings, FileText, Database, Bot } from "lucide-react"
import { Dialog, DialogContent } from "@/components/ui/dialog"
import { env } from "@/lib/env"

interface CommandItem {
  id: string
  title: string
  description?: string
  icon: React.ReactNode
  action: () => void
  category: string
}

export function CommandPalette() {
  const [open, setOpen] = React.useState(false)
  const [query, setQuery] = React.useState("")
  const router = useRouter()

  const commands: CommandItem[] = [
    {
      id: "dashboard",
      title: "Go to Dashboard",
      description: "Overview of all models",
      icon: <Activity className="h-4 w-4" />,
      action: () => router.push("/dashboard"),
      category: "Navigation"
    },
    {
      id: "models",
      title: "View Models",
      description: "List all monitored models",
      icon: <Brain className="h-4 w-4" />,
      action: () => router.push("/models"),
      category: "Navigation"
    },
    {
      id: "drift",
      title: "Drift Analysis",
      description: "View drift detection results",
      icon: <AlertTriangle className="h-4 w-4" />,
      action: () => router.push("/drift"),
      category: "Monitoring"
    },
    {
      id: "health",
      title: "Health Status",
      description: "Model health metrics",
      icon: <Activity className="h-4 w-4" />,
      action: () => router.push("/health"),
      category: "Monitoring"
    },
    {
      id: "llm",
      title: "LLM Monitoring",
      description: "LLM quality and cost metrics",
      icon: <Bot className="h-4 w-4" />,
      action: () => router.push("/llm"),
      category: "Monitoring"
    },
    {
      id: "datasets",
      title: "Datasets",
      description: "View and manage datasets",
      icon: <Database className="h-4 w-4" />,
      action: () => router.push("/datasets"),
      category: "Navigation"
    },
    {
      id: "remediation",
      title: "Remediation",
      description: "Auto-remediation settings",
      icon: <Settings className="h-4 w-4" />,
      action: () => router.push("/remediation"),
      category: "Settings"
    },
    {
      id: "settings",
      title: "Settings",
      description: "Workspace settings",
      icon: <Settings className="h-4 w-4" />,
      action: () => router.push("/settings"),
      category: "Settings"
    },
    {
      id: "docs",
      title: "Documentation",
      description: "API and SDK documentation",
      icon: <FileText className="h-4 w-4" />,
      action: () => window.open(`${env.NEXT_PUBLIC_API_URL}/docs`, "_blank"),
      category: "Resources"
    },
  ]

  const filteredCommands = query
    ? commands.filter(
        cmd =>
          cmd.title.toLowerCase().includes(query.toLowerCase()) ||
          cmd.description?.toLowerCase().includes(query.toLowerCase()) ||
          cmd.category.toLowerCase().includes(query.toLowerCase())
      )
    : commands

  const groupedCommands = filteredCommands.reduce((acc, cmd) => {
    if (!acc[cmd.category]) {
      acc[cmd.category] = []
    }
    acc[cmd.category].push(cmd)
    return acc
  }, {} as Record<string, CommandItem[]>)

  // Keyboard shortcut
  React.useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault()
        setOpen((open) => !open)
      }
    }
    document.addEventListener("keydown", down)
    return () => document.removeEventListener("keydown", down)
  }, [])

  return (
    <>
      {/* Hint in header */}
      <button
        onClick={() => setOpen(true)}
        className="flex items-center gap-2 px-3 py-1.5 text-sm text-muted-foreground bg-muted/50 rounded-md border border-border/30 hover:bg-muted/70 transition-colors"
      >
        <Search className="h-3.5 w-3.5" />
        <span className="hidden sm:inline">Search...</span>
        <kbd className="hidden sm:inline-flex h-5 items-center gap-1 rounded border border-border/30 bg-background/50 px-1.5 font-mono text-[10px] font-medium text-muted-foreground">
          <span className="text-xs">⌘</span>K
        </kbd>
      </button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="p-0 gap-0 overflow-hidden max-w-xl bg-background/95 backdrop-blur-sm border-border/30">
          {/* Search Input */}
          <div className="flex items-center border-b border-border/20 px-4">
            <Search className="h-4 w-4 shrink-0 text-muted-foreground" />
            <input
              className="flex h-12 w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground/50"
              placeholder="Type a command or search..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              autoFocus
            />
            <button
              onClick={() => setOpen(false)}
              className="p-1 rounded hover:bg-muted"
            >
              <X className="h-4 w-4 text-muted-foreground" />
            </button>
          </div>

          {/* Results */}
          <div className="max-h-[300px] overflow-y-auto p-2">
            {Object.entries(groupedCommands).map(([category, items]) => (
              <div key={category} className="mb-2">
                <div className="px-2 py-1.5 text-xs font-medium text-muted-foreground/70 uppercase tracking-wider">
                  {category}
                </div>
                {items.map((cmd) => (
                  <button
                    key={cmd.id}
                    onClick={() => {
                      cmd.action()
                      setOpen(false)
                    }}
                    className="flex w-full items-center gap-3 rounded-md px-2 py-2 text-sm hover:bg-muted/50 transition-colors group"
                  >
                    <span className="flex h-8 w-8 items-center justify-center rounded-md bg-muted/30 group-hover:bg-muted/50">
                      {cmd.icon}
                    </span>
                    <div className="flex flex-col items-start">
                      <span className="text-foreground">{cmd.title}</span>
                      {cmd.description && (
                        <span className="text-xs text-muted-foreground/60">
                          {cmd.description}
                        </span>
                      )}
                    </div>
                    <ChevronRight className="ml-auto h-4 w-4 text-muted-foreground/30 group-hover:text-muted-foreground/60" />
                  </button>
                ))}
              </div>
            ))}

            {filteredCommands.length === 0 && (
              <div className="py-8 text-center text-muted-foreground">
                <Command className="h-8 w-8 mx-auto mb-2 opacity-30" />
                <p className="text-sm">No results found</p>
                <p className="text-xs text-muted-foreground/60 mt-1">
                  Try searching for models, drift, or settings
                </p>
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="flex items-center justify-between border-t border-border/20 px-4 py-2 text-xs text-muted-foreground/50">
            <div className="flex items-center gap-2">
              <kbd className="rounded border border-border/30 bg-muted/30 px-1.5 py-0.5">↑↓</kbd>
              <span>Navigate</span>
            </div>
            <div className="flex items-center gap-2">
              <kbd className="rounded border border-border/30 bg-muted/30 px-1.5 py-0.5">↵</kbd>
              <span>Select</span>
            </div>
            <div className="flex items-center gap-2">
              <kbd className="rounded border border-border/30 bg-muted/30 px-1.5 py-0.5">Esc</kbd>
              <span>Close</span>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}