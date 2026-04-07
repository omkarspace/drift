"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/theme-toggle";
import { Menu, X, Github, ExternalLink } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

const navigation = [
  { name: "Dashboard", href: "/dashboard" },
  { name: "Health", href: "/health" },
  { name: "Models", href: "/models" },
  { name: "LLM", href: "/llm" },
];

const externalLinks = [
  { name: "GitHub", href: "#", icon: Github, external: true },
];

export function AppHeader() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const pathname = usePathname();

  return (
    <header className="fixed top-0 left-0 right-0 z-50">
      <div className="glass-strong mx-auto border-b border-border/30">
        <nav className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6 sm:py-3.5">
          <div className="flex items-center gap-x-6 lg:gap-x-10">
            <Link href="/" className="flex items-center gap-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-emerald-500 to-cyan-500 shadow-sm sm:h-8 sm:w-8">
                <span className="text-xs font-bold text-white sm:text-sm">D</span>
              </div>
              <span className="text-sm font-semibold tracking-tight sm:text-base">Drift</span>
            </Link>
            <div className="hidden items-center gap-x-6 lg:flex lg:gap-x-8">
              {navigation.map((item) => (
                <Link
                  key={item.name}
                  href={item.href}
                  className={`text-sm transition-colors hover:text-foreground ${
                    pathname === item.href
                      ? "text-foreground font-medium"
                      : "text-muted-foreground"
                  }`}
                >
                  {item.name}
                </Link>
              ))}
              {externalLinks.map((item) => (
                <Link
                  key={item.name}
                  href={item.href}
                  className="flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
                >
                  <item.icon className="h-4 w-4" />
                  {item.name}
                  {item.external && <ExternalLink className="h-3 w-3 opacity-50" />}
                </Link>
              ))}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <div className="hidden items-center gap-2 lg:flex">
              <Link href="/login">
                <Button variant="ghost" size="sm" className="text-sm text-muted-foreground hover:text-foreground">
                  Sign in
                </Button>
              </Link>
              <Link href="/onboarding">
                <Button 
                  size="sm" 
                  className="rounded-full bg-gradient-to-r from-emerald-500 to-cyan-500 px-4 text-sm text-white shadow-sm shadow-emerald-500/20 hover:shadow-md hover:shadow-emerald-500/25"
                >
                  Get Started
                </Button>
              </Link>
            </div>
            <button
              type="button"
              className="rounded-lg p-2 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground lg:hidden"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              aria-label="Toggle menu"
            >
              {mobileMenuOpen ? (
                <X className="h-5 w-5" />
              ) : (
                <Menu className="h-5 w-5" />
              )}
            </button>
          </div>
        </nav>
      </div>
      
      {/* Mobile menu */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2 }}
            className="glass-strong overflow-hidden border-b border-border/30 lg:hidden"
          >
            <div className="space-y-1 px-4 py-4 sm:px-6">
              {navigation.map((item) => (
                <Link
                  key={item.name}
                  href={item.href}
                  className={`flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm transition-colors hover:bg-accent hover:text-foreground ${
                    pathname === item.href ? "text-foreground" : "text-muted-foreground"
                  }`}
                  onClick={() => setMobileMenuOpen(false)}
                >
                  {item.name}
                </Link>
              ))}
              {externalLinks.map((item) => (
                <Link
                  key={item.name}
                  href={item.href}
                  className="flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  <item.icon className="h-4 w-4" />
                  {item.name}
                </Link>
              ))}
              <div className="flex flex-col gap-2 pt-3">
                <Link href="/login">
                  <Button variant="ghost" size="sm" className="justify-start text-muted-foreground">
                    Sign in
                  </Button>
                </Link>
                <Link href="/onboarding">
                  <Button 
                    size="sm" 
                    className="rounded-full bg-gradient-to-r from-emerald-500 to-cyan-500 text-white shadow-sm"
                  >
                    Get Started
                  </Button>
                </Link>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}