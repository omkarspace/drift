"use client";

import Link from "next/link";
import { Github, Twitter, BookOpen, Activity, Heart } from "lucide-react";
import { useState } from "react";
import confetti from "canvas-confetti";

const footerLinks = [
  {
    title: "Product",
    links: [
      { name: "Features", href: "#features" },
      { name: "Pricing", href: "#pricing" },
      { name: "SDK", href: "#sdk" },
      { name: "Changelog", href: "#" },
    ],
  },
  {
    title: "Resources",
    links: [
      { name: "Documentation", href: "#" },
      { name: "API Reference", href: "#" },
      { name: "Blog", href: "#" },
      { name: "Status", href: "#" },
    ],
  },
  {
    title: "Company",
    links: [
      { name: "About", href: "#" },
      { name: "Careers", href: "#" },
      { name: "Privacy", href: "/privacy" },
      { name: "Terms", href: "/terms" },
    ],
  },
];

const socialLinks = [
  { name: "Twitter", icon: Twitter, href: "#" },
  { name: "GitHub", icon: Github, href: "#" },
  { name: "Docs", icon: BookOpen, href: "#" },
  { name: "Status", icon: Activity, href: "#" },
];

export function Footer() {
  const [clickCount, setClickCount] = useState(0);
  const [easterEggFound, setEasterEggFound] = useState(false);

  const handleLogoClick = () => {
    const newCount = clickCount + 1;
    setClickCount(newCount);
    
    if (newCount >= 7 && !easterEggFound) {
      setEasterEggFound(true);
      confetti({
        particleCount: 100,
        spread: 70,
        origin: { y: 0.9 },
        colors: ["#ffffff", "#d4af37", "#fef08a"],
      });
    }
  };

  return (
    <footer className="relative border-t border-border/20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 py-14 sm:py-16">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-5">
          {/* Brand */}
          <div className="lg:col-span-2">
            <div className="flex items-center gap-2.5 mb-4">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-[var(--gradient-start)] via-[var(--gradient-mid)] to-[var(--gradient-end)] shadow-sm">
                <span className="text-xs font-black text-black" style={{ fontFamily: 'var(--font-devanagari)' }}>द</span>
              </div>
              <span className="text-sm font-bold tracking-tight">Darpan</span>
            </div>
            <p className="text-sm text-muted-foreground/70 max-w-xs leading-relaxed">
              The crystal-clear mirror for production ML. Monitor, protect, and optimize your models in real-time.
            </p>
            <div className="flex gap-2 mt-5">
              {socialLinks.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.name}
                    href={item.href}
                    className="flex h-9 w-9 items-center justify-center rounded-lg border border-border/30 text-muted-foreground/50 transition-all hover:border-border/60 hover:text-foreground hover:bg-accent/50"
                    aria-label={item.name}
                  >
                    <Icon className="h-4 w-4" />
                  </Link>
                );
              })}
            </div>
          </div>

          {/* Link columns */}
          {footerLinks.map((group) => (
            <div key={group.title}>
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground/50 mb-4">
                {group.title}
              </p>
              <ul className="space-y-2.5">
                {group.links.map((link) => (
                  <li key={link.name}>
                    <Link
                      href={link.href}
                      className="text-sm text-muted-foreground/60 transition-colors hover:text-foreground"
                    >
                      {link.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* Bottom bar */}
        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-border/20 pt-8 sm:flex-row">
          <div className="flex items-center gap-2 text-xs text-muted-foreground/40">
            <span>© {new Date().getFullYear()} Darpan.</span>
            <span>Built with</span>
            <Heart className="h-3 w-3 text-red-400 fill-red-400" />
            <span>by engineers who hate black boxes.</span>
          </div>
          
          {/* Easter egg: click 7 times to trigger */}
          <button
            onClick={handleLogoClick}
            className={`text-sm transition-all duration-300 cursor-default select-none ${
              easterEggFound
                ? "bg-gradient-to-r from-[var(--gradient-start)] via-[var(--gradient-mid)] to-[var(--gradient-end)] bg-clip-text text-transparent font-bold animate-pulse"
                : "text-muted-foreground/30 hover:text-muted-foreground/50"
            }`}
            style={{ fontFamily: 'var(--font-devanagari)' }}
            aria-label="Darpan in Hindi"
          >
            {easterEggFound ? "🪞 दर्पण — You found the secret mirror! ✨" : "दर्पण"}
          </button>
        </div>
      </div>
    </footer>
  );
}
