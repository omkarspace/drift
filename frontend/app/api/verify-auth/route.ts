import { NextResponse } from 'next/server'

export async function GET(req: Request) {
  // Extract drift_auth_token from cookies
  const cookieHeader = req.headers.get('cookie') || ''
  const match = cookieHeader.match(/drift_auth_token=([^;]+)/)
  const token = match ? match[1] : null

  if (!token) {
    return NextResponse.json({ error: 'missing_token' }, { status: 401 })
  }

  const backendBase = (process.env.BACKEND_BASE_URL || 'http://localhost:8000').toString()
  try {
    const res = await fetch(`${backendBase}/auth/supabase/me`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`,
      },
    })
    const data = await res.json().catch(() => ({}))
    return new NextResponse(JSON.stringify(data), {
      status: res.ok ? 200 : res.status,
      headers: { 'Content-Type': 'application/json' },
    })
  } catch (e) {
    return NextResponse.json({ error: 'backend_unreachable' }, { status: 503 })
  }
}
