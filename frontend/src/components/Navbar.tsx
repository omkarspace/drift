"use client"

import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { Brain, Github, Menu, X, ChevronDown, ChevronRight, Sun, Moon, Monitor, Bell, Settings, LogIn, LogOut, User, Server } from "lucide-react"
import { useState } from "react"
import { cn } from "@/lib/utils"
import { useTheme } from "./ThemeProvider"
import { NotificationCenter } from "./alerts/NotificationCenter"
import { useAuth } from "@/lib/auth-context"

const navigation = [
  { name: "Product", href: "/#features" },
  { name: "Pricing", href: "/#pricing" },
]

const heroNavigation = [
  { name: "Features", hasDropdown: true },
  { name: "Solutions", hasDropdown: false },
  { name: "Plans", hasDropdown: false },
  { name: "Learning", hasDropdown: true },
]

const dashboardNavigation = [
  { name: "Dashboard", href: "/dashboard" },
  { name: "Health", href: "/health" },
  { name: "Models", href: "/models" },
  { name: "LLM", href: "/llm" },
]

export function Navbar() {
  const pathname = usePathname()
  const router = useRouter()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [notificationsOpen, setNotificationsOpen] = useState(false)
  const [themeMenuOpen, setThemeMenuOpen] = useState(false)
  const { theme, actualTheme, toggleTheme, setTheme } = useTheme()
  const { user, isAuthenticated, backendHealth, logout } = useAuth()

  const isDashboard = pathname === "/dashboard"
  const isLogin = pathname === "/login"
  const isModelPage = pathname === "/models"
  const isLLMPage = pathname === "/llm"
  const isHealthPage = pathname === "/health"
  const isHome = pathname === "/"

  const isInApp = isDashboard || isModelPage || isLLMPage || isHealthPage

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
      <nav className={cn(
        "fixed top-0 left-0 right-0 z-50",
        isHome
          ? "bg-transparent"
          : "glass-strong border-b border-border/30 shadow-lg shadow-primary/5"
      )}>
        <div className="container mx-auto px-3 sm:px-4">
          <div className="flex h-14 md:h-16 items-center justify-between">
            {/* Logo */}
            <Link href="/" className="flex items-center gap-2.5 group animate-observatory-reveal">
              <div className={cn(
                "w-9 h-9 rounded-lg flex items-center justify-center group-hover:scale-105 transition-all duration-300",
                isHome
                  ? "bg-white/10 backdrop-blur-sm border border-white/10"
                  : "bg-gradient-to-br from-primary to-primary/60 shadow-lg shadow-primary/25 group-hover:shadow-primary/50"
              )}>
                <Brain className={cn("h-5 w-5", isHome ? "text-foreground" : "text-background")} />
              </div>
              <div>
                <span className="text-lg font-bold tracking-tight font-display">Drift</span>
                {!isHome && (
                  <span className="hidden xs:inline text-xs text-muted-foreground ml-2">Open Monitoring for AI</span>
                )}
              </div>
            </Link>

            {/* Desktop Navigation */}
            <div className="hidden md:flex items-center gap-1">
              {isHome ? (
                <>
                  {heroNavigation.map((item) => (
                    <button
                      key={item.name}
                      className="px-4 py-2 text-sm font-medium text-foreground/90 hover:text-foreground transition-colors flex items-center gap-1"
                    >
                      {item.name}
                      {item.hasDropdown && <ChevronDown className="h-3.5 w-3.5 opacity-60" />}
                    </button>
                  ))}
                </>
              ) : (isInApp) ? (
                <>
                  {dashboardNavigation.map((item) => (
                    <Link
                      key={item.name}
                      href={item.href}
                      className={cn(
                        "px-4 py-2 text-sm font-medium rounded-lg transition-colors",
                        pathname === item.href
                          ? "bg-primary/10 text-primary"
                          : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
                      )}
                    >
                      {item.name}
                    </Link>
                  ))}
                </>
              ) : (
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
              {isHome ? (
                <button className="inline-flex items-center px-4 py-2 text-sm font-medium rounded-full border border-white/20 text-foreground/90 bg-white/5 hover:bg-white/10 backdrop-blur-sm transition-all">
                  Sign Up
                </button>
              ) : (
                <>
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
                        aria-label={`${notificationsOpen ? 'Close' : 'Open'} notifications`}
                        aria-expanded={notificationsOpen}
                        className="min-w-[44px] min-h-[44px] flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors rounded-lg hover:bg-muted/50"
                        aria-haspopup="true"
                      >
                        <Bell className="h-5 w-5" />
                        <span className="absolute top-1 right-1 w-2 h-2 bg-destructive rounded-full" />
                      </button>
                    </div>
                  )}

                  {/* Theme Toggle Dropdown */}
                  <div className="relative">
                    <button
                      className="p-2 text-muted-foreground hover:text-foreground transition-colors rounded-lg hover:bg-muted/50 flex items-center gap-2"
                      aria-label="Toggle theme"
                      aria-expanded={themeMenuOpen}
                      aria-haspopup="true"
                      onClick={() => setThemeMenuOpen(!themeMenuOpen)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault()
                          setThemeMenuOpen(!themeMenuOpen)
                        }
                        if (e.key === 'Escape' && themeMenuOpen) {
                          setThemeMenuOpen(false)
                        }
                      }}
                    >
                      {actualTheme === "dark" ? (
                        <Moon className="h-5 w-5" />
                      ) : (
                        <Sun className="h-5 w-5" />
                      )}
                    </button>
                    {themeMenuOpen && (
                      <div
                        className="absolute right-0 top-full mt-2 w-40 bg-card rounded-lg shadow-lg border z-50"
                        role="menu"
                      >
                        {themeOptions.map((option) => (
                          <button
                            key={option.value}
                            onClick={() => {
                              setTheme(option.value as "light" | "dark" | "system")
                              setThemeMenuOpen(false)
                            }}
                            className={cn(
                              "w-full flex items-center gap-2 px-4 py-2 text-sm first:rounded-t-lg last:rounded-b-lg",
                              theme === option.value
                                ? "bg-primary/10 text-primary"
                                : "text-muted-foreground hover:bg-muted"
                            )}
                            role="menuitem"
                          >
                            <option.icon className="h-4 w-4" />
                            {option.label}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  <Link
                    href="/login"
                    className={cn(
                      "inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-full transition-all hover:scale-105",
                      pathname === "/login"
                        ? "bg-muted text-foreground"
                        : "border border-border text-foreground hover:bg-muted"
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
                </>
              )}
            </div>

            {/* Mobile Menu Button */}
            <button
              className="md:hidden p-3 rounded-lg touch-manipulation hover:bg-muted/50"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
              aria-expanded={mobileMenuOpen}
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
            <div className="md:hidden py-4 border-t animate-in slide-in-from-top-2">
              <div className="flex flex-col gap-1">
                {isHome ? (
                  <>
                    {heroNavigation.map((item) => (
                      <button
                        key={item.name}
                        className="px-4 py-3.5 text-base font-medium text-foreground/90 hover:text-foreground flex items-center justify-between touch-manipulation"
                        onClick={() => setMobileMenuOpen(false)}
                      >
                        {item.name}
                        {item.hasDropdown && <ChevronDown className="h-4 w-4 opacity-60" />}
                      </button>
                    ))}
                    <div className="h-px bg-border my-2" />
                    <button
                      className="mx-4 py-3.5 text-base font-semibold rounded-full border border-white/20 bg-white/5 text-foreground/90 text-center touch-manipulation"
                      onClick={() => setMobileMenuOpen(false)}
                    >
                      Sign Up
                    </button>
                  </>
                ) : (isInApp) ? (
                  <>
                    {dashboardNavigation.map((item) => (
                      <Link
                        key={item.name}
                        href={item.href}
                        className={cn(
                          "px-4 py-3.5 text-base font-medium rounded-lg touch-manipulation",
                          pathname === item.href
                            ? "bg-primary/10 text-primary"
                            : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
                        )}
                        onClick={() => setMobileMenuOpen(false)}
                      >
                        {item.name}
                      </Link>
                    ))}
                  </>
                ) : (
                  <>
                    {navigation.map((item) => (
                      <Link
                        key={item.name}
                        href={item.href}
                        className={cn(
                          "px-4 py-3.5 text-base font-medium rounded-lg touch-manipulation",
                          pathname === item.href
                            ? "bg-muted text-foreground"
                            : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
                        )}
                        onClick={() => setMobileMenuOpen(false)}
                      >
                        {item.name}
                      </Link>
                    ))}
                  </>
                )}

                {!isHome && (
                  <>
                    <div className="h-px bg-border my-2" />

                    {/* Mobile Theme Toggle */}
                    <div className="px-4 py-3">
                      <p className="text-xs font-medium text-muted-foreground mb-2">Theme</p>
                      <div className="flex gap-2">
                        {themeOptions.map((option) => (
                          <button
                            key={option.value}
                            onClick={() => setTheme(option.value as "light" | "dark" | "system")}
                            className={cn(
                              "flex-1 flex items-center justify-center gap-2 px-3 py-3 text-sm font-medium rounded-lg touch-manipulation",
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
                      className="px-4 py-3.5 text-base font-medium text-muted-foreground hover:text-foreground flex items-center gap-3 touch-manipulation"
                      onClick={() => setMobileMenuOpen(false)}
                    >
                      <Github className="h-5 w-5" />
                      GitHub
                    </Link>

                    <div className="h-px bg-border my-2" />

                    <Link
                      href="/login"
                      className="mx-4 py-3.5 text-base font-semibold rounded-lg bg-muted text-center touch-manipulation"
                      onClick={() => setMobileMenuOpen(false)}
                    >
                      Login
                    </Link>

                    <Link
                      href="/dashboard"
                      className="mx-4 py-3.5 text-base font-semibold rounded-full bg-primary text-primary-foreground text-center touch-manipulation"
                      onClick={() => setMobileMenuOpen(false)}
                    >
                      Launch Dashboard
                    </Link>
                  </>
                )}
              </div>
            </div>
          )}
        </div>
      </nav>

      {/* Notification Center Dropdown */}
      {!isHome && (
        <NotificationCenter
          isOpen={notificationsOpen}
          onClose={() => setNotificationsOpen(false)}
        />
      )}
    </>
  )
}
