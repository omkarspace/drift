import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

// Routes that should be cached
const CACHED_ROUTES = ['/', '/login']
const CACHE_CONTROL = 'public, max-age=3600, s-maxage=86400'

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl

  // Skip caching for API routes, static files, and dynamic routes
  if (
    pathname.startsWith('/api/') ||
    pathname.startsWith('/_next/') ||
    pathname.includes('.') ||
    pathname.startsWith('/auth/')
  ) {
    return NextResponse.next()
  }

  // Add security headers
  const response = NextResponse.next()
  
  // Add HSTS header in production
  if (process.env.NODE_ENV === 'production') {
    response.headers.set(
      'Strict-Transport-Security',
      'max-age=31536000; includeSubDomains; preload'
    )
  }

  return response
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - api (API routes)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     */
    '/((?!api|_next/static|_next/image|favicon.ico).*)',
  ],
}
