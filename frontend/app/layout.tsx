'use client'

import React, { useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { ClerkProvider, SignInButton, SignUpButton, SignedIn, SignedOut, UserButton } from '@clerk/nextjs'
import { 
  Layers, 
  Database, 
  Activity, 
  Wrench, 
  Shield, 
  Settings,
  Menu,
  X,
  ChevronLeft
} from 'lucide-react'
import './globals.css'

const navItems = [
  { href: '/observability', label: 'Reflection Hub', icon: Layers },
  { href: '/datasets', label: 'Datasets', icon: Database },
  { href: '/drift', label: 'Drift', icon: Activity },
  { href: '/remediation', label: 'Remediation', icon: Wrench },
  { href: '/governance', label: 'Governance', icon: Shield },
]

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const pathname = usePathname()

  return (
    <ClerkProvider>
      <html lang="en" data-theme="dark">
        <head>
          <title>Darpan - ML Observability</title>
          <meta name="viewport" content="width=device-width, initial-scale=1" />
          <link rel="preconnect" href="https://fonts.googleapis.com" />
          <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
          <link href="https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700&display=swap" rel="stylesheet" />
        </head>
        <body className="bg-background text-foreground">
          <div className="flex min-h-screen">
            {/* Mobile overlay */}
            {sidebarOpen && (
              <div 
                className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40 lg:hidden"
                onClick={() => setSidebarOpen(false)}
              />
            )}
            
            {/* Sidebar */}
            <aside className={`
              fixed lg:sticky top-0 left-0 z-50 h-screen w-64 bg-card border-r border-border
              transform transition-transform duration-300 ease-in-out
              ${sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
            `}>
              <div className="flex flex-col h-full">
                {/* Logo */}
                <div className="p-6 border-b border-border">
                  <Link href="/" className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-400 to-indigo-500 flex items-center justify-center">
                      <Activity className="w-5 h-5 text-white" />
                    </div>
                    <div>
                      <span className="font-outfit font-bold text-lg">Darpan</span>
                      <p className="text-xs text-muted-foreground">ML Observability</p>
                    </div>
                  </Link>
                </div>

                {/* Navigation */}
                <nav className="flex-1 p-4 space-y-1">
                  {navItems.map((item) => {
                    const isActive = pathname === item.href
                    const Icon = item.icon
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={() => setSidebarOpen(false)}
                        className={`
                          flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200
                          ${isActive 
                            ? 'bg-primary/10 text-primary font-medium' 
                            : 'text-muted-foreground hover:text-foreground hover:bg-secondary/50'
                          }
                        `}
                      >
                        <Icon className={`w-5 h-5 ${isActive ? 'text-cyan-400' : ''}`} />
                        <span>{item.label}</span>
                      </Link>
                    )
                  })}
                </nav>

                {/* Bottom section */}
                <div className="p-4 border-t border-border">
                  <Link
                    href="/settings"
                    className="flex items-center gap-3 px-4 py-3 rounded-xl text-muted-foreground hover:text-foreground hover:bg-secondary/50 transition-all"
                  >
                    <Settings className="w-5 h-5" />
                    <span>Settings</span>
                  </Link>
                  
                  <div className="mt-4">
                    <SignedOut>
                      <div className="space-y-2">
                        <SignInButton>
                          <button className="w-full px-4 py-2.5 rounded-xl bg-primary text-primary-foreground font-medium text-sm hover:bg-primary/90 transition-all">
                            Sign In
                          </button>
                        </SignInButton>
                      </div>
                    </SignedOut>
                    <SignedIn>
                      <UserButton 
                        appearance={{
                          elements: {
                            avatarBox: "w-10 h-10"
                          }
                        }}
                      />
                    </SignedIn>
                  </div>
                </div>
              </div>
            </aside>

            {/* Main content */}
            <div className="flex-1 flex flex-col min-h-screen">
              {/* Top bar */}
              <header className="sticky top-0 z-30 h-16 px-6 flex items-center justify-between border-b border-border bg-card/80 backdrop-blur-xl">
                <button 
                  className="lg:hidden p-2 -ml-2 rounded-lg hover:bg-secondary transition-colors"
                  onClick={() => setSidebarOpen(!sidebarOpen)}
                >
                  {sidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
                </button>

                <div className="flex-1 lg:flex-none" />

                <div className="flex items-center gap-4">
                  <button
                    onClick={() => {
                      const root = document.documentElement
                      const current = root.getAttribute('data-theme') || 'dark'
                      root.setAttribute('data-theme', current === 'dark' ? 'light' : 'dark')
                    }}
                    className="p-2 rounded-lg hover:bg-secondary transition-colors text-muted-foreground hover:text-foreground"
                  >
                    <span className="text-sm">Theme</span>
                  </button>
                </div>
              </header>

              {/* Page content */}
              <main className="flex-1 p-6 lg:p-8">
                {children}
              </main>
            </div>
          </div>
        </body>
      </html>
    </ClerkProvider>
  )
}