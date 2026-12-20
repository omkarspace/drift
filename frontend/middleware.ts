import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

/**
 * Lightweight Next.js middleware for security headers.
 * Self-hosted JWT authentication is enforced by the FastAPI backend and api-client.
 */
export function middleware(_request: NextRequest) {
  const response = NextResponse.next()
  response.headers.set('X-Content-Type-Options', 'nosniff')
  response.headers.set('X-Frame-Options', 'DENY')
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin')
  return response
}

export const config = {
  matcher: [
    '/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)',
  ],
}
