"use client"

import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { Brain, Github, Menu, X, ChevronRight, Sun, Moon, Monitor, Bell, Settings, LogIn, LogOut, User, Server } from "lucide-react"
import { useState } from "react"
import { cn } from "@/lib/utils"
import { useTheme } from "./ThemeProvider"
import { NotificationCenter } from "./NotificationCenter"
import { useAuth } from "@/lib/auth-context"

const navigation = [
  { name: "Product", href: "/#features" },
  { name: "Pricing", href: "/#pricing" },
  { name: "Docs", href: "#" },
]

export function Navbar() {
  const pathname = usePathname()
  const router = useRouter()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [notificationsOpen, setNotificationsOpen] = useState(false)
  const { theme, actualTheme, toggleTheme, setTheme } = useTheme()
  const { user, isAuthenticated, backendHealth, logout } = useAuth()

  const isDashboard = pathname === "/dashboard"
  const isLogin = pathname === "/login"

  const handleLogout = () => {
    logout()
    router.push("/")
  }

  const themeOptions = [
    { value: "light", label: "Light", icon: Sun },
    { value: "dark", label: "Dark", icon: Moon },
    { value: "system", label: "System", icon: Monitor },
  ]

  return (
    <>
      <nav className="fixed top-0 left-0 right-0 z-50 glass-strong border-b border-border/30 shadow-lg shadow-primary/5">
        <div className="container mx-auto px-4">
          <div className="flex h-16 items-center justify-between">
            {/* Logo */}
            <Link href="/" className="flex items-center gap-2.5 group animate-observatory-reveal">
              <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-primary to-primary/60 flex items-center justify-center shadow-lg shadow-primary/25 group-hover:shadow-primary/50 group-hover:scale-105 transition-all duration-300">
                <Brain className="h-5 w-5 text-background" />
              </div>
              <div>
                <span className="text-lg font-bold tracking-tight font-display">Drift</span>
                <span className="hidden xs:inline text-xs text-muted-foreground ml-2">Open Monitoring for AI</span>
              </div>
            </Link>

            {/* Desktop Navigation */}
            <div className="hidden md:flex items-center gap-1">
              {!isDashboard && (
                <>
                  {navigation.map((item) => (
                    <Link
                      key={item.name}
                      href={item.href}
                      className="px-4 py-2 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors rounded-lg hover:bg-muted/50"
                    >
                      {item.name}
                    </Link>
                  ))}
                </>
              )}
            </div>

            {/* Desktop CTA */}
            <div className="hidden md:flex items-center gap-2">
              <Link
                href="https://github.com"
                target="_blank"
                className="p-2 text-muted-foreground hover:text-foreground transition-colors"
              >
                <Github className="h-5 w-5" />
              </Link>
              
              {/* Notifications (only on dashboard) */}
              {isDashboard && (
                <div className="relative">
                  <button
                    onClick={() => setNotificationsOpen(!notificationsOpen)}
                    className="p-2 text-muted-foreground hover:text-foreground transition-colors rounded-lg hover:bg-muted/50 relative"
                    aria-label="Notifications"
                  >
                    <Bell className="h-5 w-5" />
                    <span className="absolute top-1 right-1 w-2 h-2 bg-destructive rounded-full" />
                  </button>
                </div>
              )}
              
              {/* Theme Toggle Dropdown */}
              <div className="relative group">
                <button
                  className="p-2 text-muted-foreground hover:text-foreground transition-colors rounded-lg hover:bg-muted/50 flex items-center gap-2"
                  aria-label="Toggle theme"
                >
                  {actualTheme === "dark" ? (
                    <Moon className="h-5 w-5" />
                  ) : (
                    <Sun className="h-5 w-5" />
                  )}
                </button>
                {/* Theme Dropdown */}
                <div className="absolute right-0 top-full mt-2 w-40 bg-card rounded-lg shadow-lg border opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all z-50">
                  {themeOptions.map((option) => (
                    <button
                      key={option.value}
                      onClick={() => setTheme(option.value as "light" | "dark" | "system")}
                      className={cn(
                        "w-full flex items-center gap-2 px-4 py-2 text-sm first:rounded-t-lg last:rounded-b-lg",
                        theme === option.value
                          ? "bg-primary/10 text-primary"
                          : "text-muted-foreground hover:bg-muted"
                      )}
                    >
                      <option.icon className="h-4 w-4" />
                      {option.label}
                    </button>
                  ))}
                </div>
              </div>
              
              <Link
                href="/login"
                className={cn(
                  "inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-full transition-all hover:scale-105",
                  pathname === "/login"
                    ? "bg-primary text-primary-foreground shadow-glow-primary"
                    : "bg-primary text-primary-foreground hover:bg-primary/90 hover:shadow-lg hover:shadow-primary/25"
                )}
              >
                Login
              </Link>
              
              <Link
                href="/dashboard"
                className={cn(
                  "inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-full transition-all hover:scale-105",
                  pathname === "/dashboard"
                    ? "bg-primary text-primary-foreground shadow-glow-primary"
                    : "bg-primary text-primary-foreground hover:bg-primary/90 hover:shadow-lg hover:shadow-primary/25"
                )}
              >
                {isAuthenticated ? (
                  <>Dashboard <ChevronRight className="h-4 w-4" /></>
                ) : (
                  <>Launch Dashboard <ChevronRight className="h-4 w-4" /></>
                )}
              </Link>
            </div>

            {/* Mobile Menu Button */}
            <button
              className="md:hidden p-2"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            >
              {mobileMenuOpen ? (
                <X className="h-6 w-6" />
              ) : (
                <Menu className="h-6 w-6" />
              )}
            </button>
          </div>

          {/* Mobile Navigation */}
          {mobileMenuOpen && (
            <div className="md:hidden py-4 border-t">
              <div className="flex flex-col gap-2">
                {navigation.map((item) => (
                  <Link
                    key={item.name}
                    href={item.href}
                    className={cn(
                      "px-4 py-3 text-sm font-medium rounded-lg",
                      pathname === item.href
                        ? "bg-muted text-foreground"
                        : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
                    )}
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    {item.name}
                  </Link>
                ))}
                <div className="h-px bg-border my-2" />
                
                {/* Mobile Theme Toggle */}
                <div className="px-4 py-2">
                  <p className="text-xs text-muted-foreground mb-2">Theme</p>
                  <div className="flex gap-2">
                    {themeOptions.map((option) => (
                      <button
                        key={option.value}
                        onClick={() => setTheme(option.value as "light" | "dark" | "system")}
                        className={cn(
                          "flex-1 flex items-center justify-center gap-2 px-3 py-2 text-sm font-medium rounded-lg",
                          theme === option.value
                            ? "bg-primary text-primary-foreground"
                            : "bg-muted text-muted-foreground"
                        )}
                      >
                        <option.icon className="h-4 w-4" />
                        {option.label}
                      </button>
                    ))}
                  </div>
                </div>
                
                <Link
                  href="https://github.com"
                  target="_blank"
                  className="px-4 py-3 text-sm font-medium text-muted-foreground hover:text-foreground flex items-center gap-2"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  <Github className="h-5 w-5" />
                  GitHub
                </Link>
                <Link
                  href="/dashboard"
                  className="px-4 py-3 text-sm font-semibold rounded-full bg-primary text-primary-foreground text-center"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  Launch Dashboard
                </Link>
              </div>
            </div>
          )}
        </div>
      </nav>

      {/* Notification Center Dropdown */}
      <NotificationCenter 
        isOpen={notificationsOpen} 
        onClose={() => setNotificationsOpen(false)} 
      />
    </>
  )
}
