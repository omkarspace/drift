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
      <body className="min-h-screen bg-background text-foreground antialiased">
        <AppProviders>
          <ErrorBoundary>{children}</ErrorBoundary>
        </AppProviders>
      </body>
    </html>
  )
}
