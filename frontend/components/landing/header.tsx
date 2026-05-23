"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/theme-toggle";
import { Menu, X, Github, ExternalLink, Sparkles } from "lucide-react";
import { motion, AnimatePresence, useScroll, useMotionValueEvent } from "framer-motion";

const navigation = [
  { name: "Features", href: "#features" },
  { name: "SDK", href: "#sdk" },
  { name: "Pricing", href: "#pricing" },
  { name: "Dashboard", href: "/dashboard" },
];

export function Header() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { scrollY } = useScroll();

  useMotionValueEvent(scrollY, "change", (latest) => {
    setScrolled(latest > 20);
  });

  return (
    <motion.header
      initial={{ y: -100, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
      className="fixed top-0 left-0 right-0 z-50"
    >
      <div className={`mx-auto transition-all duration-500 ${
        scrolled 
          ? "mx-4 mt-3 rounded-2xl border border-border/30 bg-card border shadow-xl" 
          : "border-b border-transparent"
      }`}>
        <nav className="mx-auto flex max-w-6xl items-center justify-between px-4 py-2.5 sm:px-6 sm:py-3">
          <div className="flex items-center gap-x-6 lg:gap-x-10">
            <Link href="/" className="group flex items-center gap-2.5">
              {/* Animated logo */}
              <div className="relative flex h-8 w-8 items-center justify-center sm:h-9 sm:w-9">
                <div className="absolute inset-0 rounded-xl bg-gradient-to-br from-primary via-violet-500 to-primary opacity-80 blur-[2px] group-hover:opacity-100 group-hover:blur-[4px] transition-all duration-300" />
                <div className="relative flex h-full w-full items-center justify-center rounded-xl bg-gradient-to-br from-primary via-violet-500 to-primary shadow-lg">
                  <span className="text-xs font-black text-primary-foreground sm:text-sm tracking-tight" style={{ fontFamily: 'var(--font-devanagari)' }}>द</span>
                </div>
              </div>
              <div className="flex flex-col">
                <span className="text-sm font-bold tracking-tight sm:text-base">Darpan</span>
                <span className="text-[9px] text-muted-foreground/50 leading-none hidden sm:block">दर्पण</span>
              </div>
            </Link>
            <div className="hidden items-center gap-x-1 lg:flex">
              {navigation.map((item) => (
                <Link
                  key={item.name}
                  href={item.href}
                  className="rounded-lg px-3 py-1.5 text-sm text-muted-foreground transition-all hover:text-foreground hover:bg-accent/50"
                >
                  {item.name}
                </Link>
              ))}
              <Link
                href="#"
                className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm text-muted-foreground transition-all hover:text-foreground hover:bg-accent/50"
              >
                <Github className="h-3.5 w-3.5" />
                GitHub
                <ExternalLink className="h-2.5 w-2.5 opacity-40" />
              </Link>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <div className="hidden items-center gap-2 lg:flex">
              <Link href="/sign-in">
                <Button variant="ghost" size="sm" className="text-sm text-muted-foreground hover:text-foreground rounded-lg">
                  Sign in
                </Button>
              </Link>
              <Link href="/onboarding">
                <Button 
                  size="sm" 
                  className="group relative rounded-full px-5 text-sm text-primary-foreground overflow-hidden"
                >
                  <div className="absolute inset-0 bg-gradient-to-r from-primary via-violet-500 to-primary animate-gradient" />
                  <span className="relative flex items-center gap-1.5">
                    <Sparkles className="h-3.5 w-3.5" />
                    Get Started
                  </span>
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
          <>
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-background/80 backdrop-blur-sm lg:hidden"
              onClick={() => setMobileMenuOpen(false)}
            />
            <motion.div
              initial={{ opacity: 0, y: -10, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.98 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              className="absolute top-full left-4 right-4 mt-2 bg-card border overflow-hidden rounded-2xl border border-border/30 shadow-2xl lg:hidden"
            >
              <div className="space-y-0.5 p-3">
                {navigation.map((item, i) => (
                  <motion.div
                    key={item.name}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.05 }}
                  >
                    <Link
                      href={item.href}
                      className="flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                      onClick={() => setMobileMenuOpen(false)}
                    >
                      {item.name}
                    </Link>
                  </motion.div>
                ))}
                <Link
                  href="#"
                  className="flex items-center gap-2 rounded-xl px-4 py-3 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  <Github className="h-4 w-4" />
                  GitHub
                </Link>
                <div className="border-t border-border/30 pt-3 mt-2 flex flex-col gap-2 px-1">
                  <Link href="/sign-in">
                    <Button variant="ghost" size="sm" className="w-full justify-start text-muted-foreground">
                      Sign in
                    </Button>
                  </Link>
                  <Link href="/onboarding">
                    <Button 
                      size="sm" 
                      className="w-full rounded-xl bg-gradient-to-r from-primary via-violet-500 to-primary text-primary-foreground"
                    >
                      <Sparkles className="mr-1.5 h-3.5 w-3.5" />
                      Get Started
                    </Button>
                  </Link>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </motion.header>
  );
}
