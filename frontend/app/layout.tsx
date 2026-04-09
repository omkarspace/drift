import type { Metadata } from 'next'
import { Geist, Geist_Mono } from 'next/font/google'
import { Analytics } from '@vercel/analytics/next'
import { ThemeProvider } from '@/components/theme-provider'
import { TransitionsProvider } from '@/components/providers/transitions-provider'
import { CommandPalette } from '@/components/command-palette'
import './globals.css'

const _geist = Geist({ subsets: ["latin"] });
const _geistMono = Geist_Mono({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: 'Drift - Minimalist ML Model Monitoring',
  description: 'Monitor live ML model health: data drift, concept drift, accuracy decay, and data quality. Get Grafana dashboards and Slack alerts.',
  generator: 'v0.app',
  icons: {
    icon: [
      {
        url: '/icon-light-32x32.png',
        media: '(prefers-color-scheme: light)',
      },
      {
        url: '/icon-dark-32x32.png',
        media: '(prefers-color-scheme: dark)',
      },
      {
        url: '/icon.svg',
        type: 'image/svg+xml',
      },
    ],
    apple: '/apple-icon.png',
  },
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="font-sans antialiased" suppressHydrationWarning>
        <ThemeProvider
          attribute="class"
          defaultTheme="dark"
          enableSystem
          disableTransitionOnChange
        >
          <TransitionsProvider>
            <div className="relative isolate min-h-screen overflow-hidden selection:bg-primary/20 bg-background">
              {/* Premium Background Elements */}
              <div className="fixed inset-0 -z-10 noise-texture pointer-events-none opacity-[0.03]" aria-hidden="true" />
              <div className="fixed inset-0 -z-20 grid-texture pointer-events-none opacity-[0.02]" aria-hidden="true" />
              
              <div className="fixed top-[-10%] left-[-10%] -z-30 h-[40%] w-[40%] rounded-full bg-gradient-to-tr from-primary/20 to-transparent blur-[120px] animate-blob" aria-hidden="true" />
              <div className="fixed bottom-[-10%] right-[-10%] -z-30 h-[40%] w-[40%] rounded-full bg-gradient-to-br from-primary/15 to-transparent blur-[120px] animate-blob [animation-delay:2s]" aria-hidden="true" />
              
              {children}
            </div>
          </TransitionsProvider>
          <CommandPalette />
        </ThemeProvider>
        {process.env.NODE_ENV === 'production' && <Analytics />}
      </body>
    </html>
  )
}
