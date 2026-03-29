"use client"

import { createContext, useContext, useEffect, useState, ReactNode } from "react"
import tokens from "../design/tokens.json"

// Use tokens.json (Direction A) to drive theming at runtime
function applyDesignTokensFromJson(themeName: 'light' | 'dark') {
  const root = document.documentElement
  const t = (tokens as any)
  const color = t?.color || {}
  if (color) {
    root.style.setProperty('--background', color.background?.[themeName] ?? '#fff')
    root.style.setProperty('--surface', color.surface?.[themeName] ?? '#fff')
    root.style.setProperty('--foreground', color.text?.[themeName] ?? '#000')
    root.style.setProperty('--border', color.border?.[themeName] ?? '#e5e7eb')
    root.style.setProperty('--muted', color.muted?.[themeName] ?? '#6b7280')
    root.style.setProperty('--primary', color.primary?.[themeName] ?? '#2563eb')
    root.style.setProperty('--secondary', color.secondary?.[themeName] ?? '#14b8a6')
  }
  const typography = (tokens as any).typography || {}
  if (typography?.fontFamily?.body) {
    root.style.setProperty('--font-sans', typography.fontFamily.body)
  }
  if (typography?.fontFamily?.display) {
    root.style.setProperty('--font-display', typography.fontFamily.display)
  }
}

type Theme = "light" | "dark" | "system"

type ThemeContextType = {
  theme: Theme
  actualTheme: "light" | "dark"
  toggleTheme: () => void
  setTheme: (theme: Theme) => void
}

const ThemeContext = createContext<ThemeContextType>({
  theme: "system",
  actualTheme: "dark",
  toggleTheme: () => {},
  setTheme: () => {},
})

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<Theme>("system")
  const [actualTheme, setActualTheme] = useState<"light" | "dark">("dark")
  const [mounted, setMounted] = useState(false)

  // Apply design tokens on initial mount and on theme changes
  useEffect(() => {
    // Apply the effective theme immediately if in the browser
    const t = theme === 'system' ? getSystemTheme() : theme
    applyDesignTokensFromJson(t)
  }, [theme, mounted])

  // Get system preference
  const getSystemTheme = (): "light" | "dark" => {
    if (typeof window !== "undefined" && window.matchMedia) {
      return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"
    }
    return "dark"
  }

  useEffect(() => {
    setMounted(true)
    const stored = localStorage.getItem("theme") as Theme | null
    if (stored && ["light", "dark", "system"].includes(stored)) {
      setThemeState(stored)
    }
  }, [])

  // Update actual theme based on theme setting and system preference
  useEffect(() => {
    if (!mounted) return

    let resolvedTheme: "light" | "dark"
    if (theme === "system") {
      resolvedTheme = getSystemTheme()
    } else {
      resolvedTheme = theme
    }
    
    setActualTheme(resolvedTheme)
    
    const root = window.document.documentElement
    root.classList.remove("light", "dark")
    root.classList.add(resolvedTheme)
    localStorage.setItem("theme", theme)
  }, [theme, mounted])

  // Listen for system theme changes
  useEffect(() => {
    if (!mounted || theme !== "system") return

    const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)")
    const handleChange = (e: MediaQueryListEvent) => {
      const newTheme = e.matches ? "dark" : "light"
      setActualTheme(newTheme)
      const root = window.document.documentElement
      root.classList.remove("light", "dark")
      root.classList.add(newTheme)
    }

    mediaQuery.addEventListener("change", handleChange)
    return () => mediaQuery.removeEventListener("change", handleChange)
  }, [theme, mounted])

  const toggleTheme = () => {
    const themes: Theme[] = ["light", "dark", "system"]
    const currentIndex = themes.indexOf(theme)
    const nextIndex = (currentIndex + 1) % themes.length
    setThemeState(themes[nextIndex])
  }

  const setTheme = (newTheme: Theme) => {
    setThemeState(newTheme)
  }

  // Return default context during SSR/mount
  if (!mounted) {
    return (
      <ThemeContext.Provider value={{ theme: "system", actualTheme: "dark", toggleTheme, setTheme }}>
        {children}
      </ThemeContext.Provider>
    )
  }

  return (
    <ThemeContext.Provider value={{ theme, actualTheme, toggleTheme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  )
}

export function useTheme() {
  return useContext(ThemeContext)
}
