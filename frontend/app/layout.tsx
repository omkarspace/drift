import type { Metadata } from 'next'
import { Space_Grotesk, Noto_Sans_Devanagari } from 'next/font/google'
import { Analytics } from '@vercel/analytics/next'
import { ThemeProvider } from '@/components/theme-provider'
import { TransitionsProvider } from '@/components/providers/transitions-provider'
import { CommandPalette } from '@/components/command-palette'
import { CookieConsent } from '@/components/cookie-consent'
import './globals.css'

const spaceGrotesk = Space_Grotesk({ subsets: ["latin"], variable: '--font-space' });
const notoSansDevanagari = Noto_Sans_Devanagari({ subsets: ["devanagari"], weight: ['400', '700'], variable: '--font-devanagari' });

export const metadata: Metadata = {
  title: 'Darpan (दर्पण) - Quality & Truth Reflected in ML',
  description: 'Reflecting the Truth of Production ML. Uncover tabular drift, concept shifts, and LLM query quality in a crystal clear mirror of your model performance.',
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
      <body className={`${spaceGrotesk.variable} ${notoSansDevanagari.variable} font-sans antialiased`} suppressHydrationWarning>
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
          <CookieConsent />
        </ThemeProvider>
        {process.env.NODE_ENV === 'production' && <Analytics />}
      </body>
    </html>
  )
}
