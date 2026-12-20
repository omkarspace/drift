import type { Metadata } from 'next'
import React from 'react'
import { AppProviders } from '@/components/providers/AppProviders'
import { ErrorBoundary } from '@/components/shared/ErrorBoundary'
import './globals.css'

export const metadata: Metadata = {
  title: 'Darpan — ML & LLM Observability',
  description:
    'Self-hosted ML drift detection, RAG/LLM evaluation, prompt registry, and MCP observability.',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500;600;700&family=Lora:ital,wght@0,400..700;1,400..700&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen bg-background font-sans text-foreground antialiased">
        <AppProviders>
          <ErrorBoundary>{children}</ErrorBoundary>
        </AppProviders>
      </body>
    </html>
  )
}
