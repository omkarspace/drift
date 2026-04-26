import { NextRequest, NextResponse } from 'next/server'
import { v4 as uuidv4 } from 'uuid'
import logger from '@/lib/logger'

export function middleware(req: NextRequest) {
  const id = req.headers.get('x-request-id') || uuidv4()
  // Log incoming request
  logger.info({ method: req.method, path: req.nextUrl.pathname, requestId: id }, 'http_request')
  const res = NextResponse.next()
  res.headers.set('X-Request-Id', id)
  return res
}

export const config = {
  matcher: '/:path*'
}
