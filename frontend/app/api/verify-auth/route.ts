import { NextRequest, NextResponse } from 'next/server'
import { env } from '@/lib/env'

/**
 * Verifies a self-hosted JWT Bearer token against the Darpan FastAPI backend.
 */
export async function GET(request: NextRequest) {
  const authHeader = request.headers.get('authorization')
  if (!authHeader?.startsWith('Bearer ')) {
    return NextResponse.json({ authenticated: false }, { status: 401 })
  }

  try {
    const res = await fetch(`${env.NEXT_PUBLIC_API_URL}/api/v1/auth/me`, {
      headers: { Authorization: authHeader },
      cache: 'no-store',
    })

    if (!res.ok) {
      return NextResponse.json({ authenticated: false }, { status: 401 })
    }

    const user = await res.json()
    return NextResponse.json({ authenticated: true, user })
  } catch {
    return NextResponse.json(
      { authenticated: false, error: 'Backend auth service unreachable' },
      { status: 503 }
    )
  }
}
