import { NextRequest, NextResponse } from 'next/server'
import { v4 as uuidv4 } from 'uuid'
import logger from '@/lib/logger'

export async function middleware(req: NextRequest) {
  const id = req.headers.get('x-request-id') || uuidv4()
  // Log incoming request
  logger.info({ method: req.method, path: req.nextUrl.pathname, requestId: id }, 'http_request')
  // Simple SSR authentication guard based on a cookie set by the frontend
  const cookieHeader = req.headers.get('cookie') || ''
  const tokenMatch = cookieHeader.match(/drift_auth_token=([^;]+)/)
  const token = tokenMatch ? tokenMatch[1] : null
  const path = req.nextUrl.pathname
  const isPublicPath = path === '/' || path.startsWith('/login') || path.startsWith('/signup') || path.startsWith('/onboarding') || path.startsWith('/health') || path.startsWith('/privacy') || path.startsWith('/terms')
  if (!token && !isPublicPath) {
    const loginUrl = req.nextUrl.clone()
    loginUrl.pathname = '/login'
    // Preserve the intended destination as a query parameter so users can be redirected after login
    loginUrl.searchParams.set('redirect', path)
    return NextResponse.redirect(loginUrl)
  }
  // If token exists, verify with backend for production-grade session validation
  if (token) {
    try {
      const backendBase = (process.env.BACKEND_BASE_URL || 'http://localhost:8000').toString()
      const res = await fetch(`${backendBase}/auth/supabase/me`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      })
      if (!res.ok) {
        const loginUrl = req.nextUrl.clone(); loginUrl.pathname = '/login'
        return NextResponse.redirect(loginUrl)
      }
    } catch {
      const loginUrl = req.nextUrl.clone(); loginUrl.pathname = '/login'
      return NextResponse.redirect(loginUrl)
    }
  }
  const res = NextResponse.next()
  // Content Security Policy for production hardening
  res.headers.set('Content-Security-Policy', "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval'; connect-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; font-src 'self';")
  res.headers.set('X-Request-Id', id)
  return res
}

export const config = {
  matcher: '/:path*'
}
