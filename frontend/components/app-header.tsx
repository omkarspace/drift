"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/theme-toggle";
import { Menu, X, Github, ExternalLink } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

const navigation = [
  { name: "The Mirror", href: "/dashboard" },
  { name: "System Fidelity", href: "/health" },
  { name: "Reflectors", href: "/models" },
  { name: "Linguistic Fidelity", href: "/llm" },
];

const externalLinks = [
  { name: "GitHub", href: "#", icon: Github, external: true },
];

export function AppHeader() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const pathname = usePathname();

  return (
    <header className="fixed top-2 sm:top-4 left-0 right-0 z-50 px-2 sm:px-4">
      <div className="glass-strong mx-auto rounded-2xl border border-white/10 dark:border-white/5 shadow-premium max-w-6xl overflow-hidden">
        <nav className="mx-auto flex items-center justify-between px-4 py-2 sm:px-6 sm:py-3">
          <div className="flex items-center gap-x-6 lg:gap-x-10">
            <Link href="/" className="flex items-center gap-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-[var(--gradient-start)] to-[var(--gradient-end)] shadow-sm sm:h-8 sm:w-8 animate-gradient">
                <span className="text-xs font-bold text-white sm:text-sm">D</span>
              </div>
              <span className="text-sm font-semibold tracking-tight sm:text-base gradient-text">Darpan</span>
            </Link>
            <div className="hidden items-center gap-x-6 lg:flex lg:gap-x-8">
              {navigation.map((item) => (
                <Link
                  key={item.name}
                  href={item.href}
                  className={`relative text-sm transition-all duration-300 hover:text-foreground group py-1 ${
                    pathname === item.href
                      ? "text-foreground font-semibold"
                      : "text-muted-foreground/80"
                  }`}
                >
                  {item.name}
                  {pathname === item.href && (
                    <motion.div
                      layoutId="nav-active"
                      className="absolute -bottom-1 left-0 right-0 h-0.5 bg-gradient-to-r from-[var(--gradient-start)] to-[var(--gradient-end)] rounded-full"
                      transition={{ type: "spring", stiffness: 380, damping: 30 }}
                    />
                  )}
                  <div className="absolute -bottom-1 left-0 right-0 h-0.5 bg-foreground/10 rounded-full transition-all duration-300 scale-x-0 group-hover:scale-x-100 origin-left" />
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
                  className="rounded-full bg-gradient-to-r from-[var(--gradient-start)] to-[var(--gradient-end)] px-4 text-sm text-white shadow-sm shadow-primary/20 hover:shadow-md hover:shadow-primary/25 transition-all duration-300"
                >
                  Reflect Now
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
                    className="rounded-full bg-gradient-to-r from-[var(--gradient-start)] to-[var(--gradient-end)] text-white shadow-sm w-full"
                  >
                    Reflect Now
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