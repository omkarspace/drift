"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { Brain, Github, Menu, X, ChevronDown, ChevronRight, Sun, Moon, Monitor, Bell } from "lucide-react"
import { useState } from "react"
import { Button } from "@/components/ui/button"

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
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [themeMenuOpen, setThemeMenuOpen] = useState(false)
  const [theme, setTheme] = useState("system")

  const isDashboard = pathname === "/dashboard"
  const isLogin = pathname === "/sign-in"
  const isModelPage = pathname === "/models"
  const isLLMPage = pathname === "/llm"
  const isHealthPage = pathname === "/health"
  const isHome = pathname === "/"

  const isInApp = isDashboard || isModelPage || isLLMPage || isHealthPage

  const themeOptions = [
    { value: "light", label: "Light", icon: Sun },
    { value: "dark", label: "Dark", icon: Moon },
    { value: "system", label: "System", icon: Monitor },
  ]

  return (
    <>
      <nav className={`fixed top-0 left-0 right-0 z-50 ${
        isHome
          ? "bg-transparent"
          : "bg-background border-b"
      }`}>
        <div className="container mx-auto px-3 sm:px-4">
          <div className="flex h-14 md:h-16 items-center justify-between">
            <Link href="/" className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-lg flex items-center justify-center bg-primary">
                <Brain className="h-5 w-5 text-primary-foreground" />
              </div>
              <div>
                <span className="text-lg font-bold tracking-tight">Darpan</span>
                {!isHome && (
                  <span className="hidden xs:inline text-xs text-muted-foreground ml-2">The Reflexive Observer</span>
                )}
              </div>
            </Link>

            <div className="hidden md:flex items-center gap-1">
              {isHome ? (
                <>
                  {heroNavigation.map((item) => (
                    <button
                      key={item.name}
                      className="px-4 py-2 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors flex items-center gap-1"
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
                      className={`px-4 py-2 text-sm font-medium rounded-md transition-colors ${
                        pathname === item.href
                          ? "bg-accent text-accent-foreground"
                          : "text-muted-foreground hover:text-foreground hover:bg-accent"
                      }`}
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
                      className="px-4 py-2 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors rounded-md hover:bg-accent"
                    >
                      {item.name}
                    </Link>
                  ))}
                </>
              )}
            </div>

            <div className="hidden md:flex items-center gap-2">
              {isHome ? (
                <Button variant="outline" size="sm">
                  Sign Up
                </Button>
              ) : (
                <>
                  <Link
                    href="https://github.com"
                    target="_blank"
                    className="p-2 text-muted-foreground hover:text-foreground transition-colors"
                  >
                    <Github className="h-5 w-5" />
                  </Link>

                  {isDashboard && (
                    <button
                      className="p-2 text-muted-foreground hover:text-foreground transition-colors rounded-md hover:bg-accent relative"
                    >
                      <Bell className="h-5 w-5" />
                      <span className="absolute top-1 right-1 w-2 h-2 bg-destructive rounded-full" />
                    </button>
                  )}

                  <div className="relative">
                    <button
                      className="p-2 text-muted-foreground hover:text-foreground transition-colors rounded-md hover:bg-accent flex items-center gap-2"
                      onClick={() => setThemeMenuOpen(!themeMenuOpen)}
                    >
                      {theme === "dark" ? (
                        <Moon className="h-5 w-5" />
                      ) : (
                        <Sun className="h-5 w-5" />
                      )}
                    </button>
                    {themeMenuOpen && (
                      <div className="absolute right-0 top-full mt-2 w-40 bg-popover rounded-md shadow-md border z-50">
                        {themeOptions.map((option) => (
                          <button
                            key={option.value}
                            onClick={() => {
                              setTheme(option.value)
                              setThemeMenuOpen(false)
                            }}
                            className={`w-full flex items-center gap-2 px-4 py-2 text-sm first:rounded-t-md last:rounded-b-md ${
                              theme === option.value
                                ? "bg-accent text-accent-foreground"
                                : "text-muted-foreground hover:bg-accent"
                            }`}
                          >
                            <option.icon className="h-4 w-4" />
                            {option.label}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  <Link href="/sign-in">
                    <Button variant="outline" size="sm">
                      Login
                    </Button>
                  </Link>

                  <Link href="/dashboard">
                    <Button size="sm">
                      Launch Dashboard <ChevronRight className="h-4 w-4" />
                    </Button>
                  </Link>
                </>
              )}
            </div>

            <button
              className="md:hidden p-3 rounded-md touch-manipulation hover:bg-accent"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            >
              {mobileMenuOpen ? (
                <X className="h-6 w-6" />
              ) : (
                <Menu className="h-6 w-6" />
              )}
            </button>
          </div>

          {mobileMenuOpen && (
            <div className="md:hidden py-4 border-t">
              <div className="flex flex-col gap-1">
                {isHome ? (
                  <>
                    {heroNavigation.map((item) => (
                      <button
                        key={item.name}
                        className="px-4 py-3.5 text-base font-medium text-muted-foreground hover:text-foreground flex items-center justify-between"
                        onClick={() => setMobileMenuOpen(false)}
                      >
                        {item.name}
                        {item.hasDropdown && <ChevronDown className="h-4 w-4 opacity-60" />}
                      </button>
                    ))}
                  </>
                ) : (isInApp) ? (
                  <>
                    {dashboardNavigation.map((item) => (
                      <Link
                        key={item.name}
                        href={item.href}
                        className={`px-4 py-3.5 text-base font-medium rounded-md ${
                          pathname === item.href
                            ? "bg-accent text-accent-foreground"
                            : "text-muted-foreground hover:text-foreground hover:bg-accent"
                        }`}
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
                        className="px-4 py-3.5 text-base font-medium rounded-md text-muted-foreground hover:text-foreground hover:bg-accent"
                        onClick={() => setMobileMenuOpen(false)}
                      >
                        {item.name}
                      </Link>
                    ))}
                  </>
                )}
              </div>
            </div>
          )}
        </div>
      </nav>
    </>
  )
}
