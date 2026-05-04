import React from 'react'
import Link from 'next/link'
import { ClerkProvider, SignInButton, SignUpButton, Show, UserButton } from '@clerk/nextjs'
import './globals.css'

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <ClerkProvider>
      <html lang="en">
        <head>
          <title>Darpan - ML Observability</title>
          <meta name="viewport" content="width=device-width, initial-scale=1" />
          <meta charSet="utf-8" />
        </head>
        <body>
          <header style={{ padding: '12px 16px', borderBottom: '1px solid var(--card-border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
              <strong>Darpan Studio</strong>
              <nav>
                <Link href="/observability">Observability Hub</Link>
                <span style={{ marginLeft: 12 }}>|</span>
                <Link href="/datasets">Datasets</Link>
                <span style={{ marginLeft: 12 }}>|</span>
                <Link href="/drift">Drift</Link>
                <span style={{ marginLeft: 12 }}>|</span>
                <Link href="/remediation">Remediation</Link>
                <span style={{ marginLeft: 12 }}>|</span>
                <Link href="/governance">Governance</Link>
              </nav>
            </div>
            <div>
              <Show when="signed-out">
                <SignInButton />
                <SignUpButton />
              </Show>
              <Show when="signed-in">
                <UserButton />
              </Show>
            </div>
          </header>
          <div style={{ position: 'fixed', top: 8, right: 16 }}>
            <button className="btn btn-secondary" onClick={() => {
              const root = document.documentElement;
              const current = root.getAttribute('data-theme') || 'light';
              const next = current === 'dark' ? 'light' : 'dark';
              root.setAttribute('data-theme', next);
            }}>
              Theme
            </button>
          </div>
          <main style={{ padding: 16 }}>
            {children}
          </main>
        </body>
      </html>
    </ClerkProvider>
  )
}