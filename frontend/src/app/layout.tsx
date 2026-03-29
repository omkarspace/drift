import type { Metadata, Viewport } from "next"
import { Instrument_Sans, Fraunces, JetBrains_Mono, Inter, Merriweather } from "next/font/google"
import "./globals.css"
import { Navbar } from "@/components/Navbar"
import { ThemeProvider } from "@/components/ThemeProvider"
import { AuthProvider } from "@/lib/auth-context"
import { SupabaseAuthProvider } from "@/lib/supabase-auth-context"

const instrumentSans = Instrument_Sans({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
})

const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-serif",
  display: "swap",
})

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  display: "swap",
})

// Premium minimalist typography: Inter for body, Merriweather for display
const inter = Inter({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
})

const merriwether = Merriweather({
  subsets: ["latin"],
  variable: "--font-display",
  display: "swap",
})

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  userScalable: true,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#1a1a2e" },
  ],
}

export const metadata: Metadata = {
  metadataBase: new URL("https://lumen-ai.dev"),
  title: {
    default: "Drift | AI Model Monitoring Platform",
    template: "%s | Drift",
  },
  description: "Enterprise-grade AI model monitoring with real-time drift detection, performance tracking, and proactive alerting. Built for production ML systems.",
  keywords: [
    "ML monitoring",
    "machine learning",
    "model performance",
    "drift detection",
    "AI observability",
    "MLOps",
    "model serving",
    "data drift",
    "concept drift",
  ],
  authors: [
    {
      name: "Drift Team",
      url: "https://github.com/lumen-ai",
    },
  ],
  creator: "Drift",
  publisher: "Drift",
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  openGraph: {
    type: "website",
    locale: "en_US",
    url: "https://lumen-ai.dev",
    siteName: "Drift",
    title: "Drift | AI Model Monitoring Platform",
    description: "Enterprise-grade AI model monitoring with real-time drift detection, performance tracking, and proactive alerting.",
    images: [
      {
        url: "/og-image.png",
        width: 1200,
        height: 630,
        alt: "Drift - AI Model Monitoring",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Drift | AI Model Monitoring Platform",
    description: "Enterprise-grade AI model monitoring with real-time drift detection, performance tracking, and proactive alerting.",
    images: ["/og-image.png"],
    creator: "@lumen_ai",
  },
  icons: {
    icon: [
      { url: "/favicon.ico" },
      { url: "/favicon-16x16.png", sizes: "16x16", type: "image/png" },
      { url: "/favicon-32x32.png", sizes: "32x32", type: "image/png" },
    ],
    apple: [
      { url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
    ],
  },
  manifest: "/manifest.json",
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" suppressHydrationWarning className={`${instrumentSans.variable} ${fraunces.variable} ${jetbrainsMono.variable} ${inter.variable} ${merriwether.variable} font-sans antialiased`}>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      </head>
      <body suppressHydrationWarning className="min-h-screen bg-background text-foreground font-sans antialiased theme-transition">
        {/* Skip link for accessibility (WCAG 2.4.1) */}
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 focus:z-50 focus:px-4 focus:py-2 focus:bg-primary focus:text-primary-foreground focus:rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/50"
        >
          Skip to main content
        </a>
        <ThemeProvider>
          <AuthProvider>
            <SupabaseAuthProvider>
              <Navbar />
              <main id="main-content" className="flex-1 pt-14 md:pt-16">
                {children}
              </main>
            </SupabaseAuthProvider>
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  )
}
