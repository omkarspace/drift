import { NextResponse } from 'next/server'

export async function POST(req: Request) {
  try {
    const body = await req.json()
    const token = body?.token
    if (!token || typeof token !== 'string') {
      return NextResponse.json({ error: 'missing_token' }, { status: 400 })
    }

    const res = NextResponse.json({ ok: true })
    // Set HttpOnly session cookie for SSR gates
    const secure = process.env.NODE_ENV === 'production'
    res.cookies.set('drift_auth_token', token, {
      httpOnly: true,
      secure,
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24, // 24 hours
    })
    return res
  } catch (e) {
    return NextResponse.json({ error: 'invalid_request' }, { status: 400 })
  }
}
