'use client'

import React, { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowRight, Layers } from 'lucide-react'
import { apiClient, ApiClientError } from '@/lib/api-client'
import { useAuthStore } from '@/stores/auth-store'

interface TokenResponse {
  access_token: string
  refresh_token?: string
  token_type: string
}

export default function LoginPage() {
  const router = useRouter()
  const setSession = useAuthStore((s) => s.setSession)

  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setLoading(true)

    try {
      const endpoint = mode === 'login' ? '/api/v1/auth/login' : '/api/v1/auth/register'
      const body = mode === 'login' ? { username, password } : { username, email, password }

      const data = await apiClient.post<TokenResponse>(endpoint, body, { skipAuth: true })
      setSession({
        accessToken: data.access_token,
        refreshToken: data.refresh_token ?? null,
      })
      router.push('/dashboard')
    } catch (err) {
      if (err instanceof ApiClientError) {
        setError(err.message)
      } else {
        setError('Unable to reach the Darpan API. Confirm the backend is running.')
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-[#070709] px-6 text-zinc-100">
      <div
        aria-hidden
        className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_60%_50%_at_50%_0%,rgba(56,189,248,0.12),transparent_70%)]"
      />
      <div
        aria-hidden
        className="pointer-events-none fixed inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.025)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.025)_1px,transparent_1px)] bg-[size:56px_56px] [mask-image:radial-gradient(ellipse_70%_60%_at_50%_30%,#000_50%,transparent_100%)]"
      />

      <div className="relative z-10 w-full max-w-sm">
        <div className="mb-8 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-white/15 bg-gradient-to-br from-sky-400/20 to-indigo-500/20">
              <Layers className="h-3.5 w-3.5 text-sky-300" />
            </span>
            <span className="text-sm font-semibold tracking-tight text-white">darpan</span>
          </Link>
          <span className="rounded-full border border-white/10 bg-white/[0.03] px-2.5 py-0.5 font-mono text-[10px] text-zinc-400">
            self-hosted
          </span>
        </div>

        <div className="rounded-2xl border border-white/10 bg-[#0d0d10]/90 p-7 shadow-[0_24px_70px_rgba(0,0,0,0.6)] backdrop-blur-xl">
          <h1 className="text-xl font-semibold tracking-tight text-white">
            {mode === 'login' ? 'Sign in to Darpan' : 'Create an account'}
          </h1>
          <p className="mt-1.5 text-xs text-zinc-400">
            Authenticates against your local API using HS256 JWT.
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label htmlFor="username" className="block text-xs font-medium text-zinc-300">
                Username
              </label>
              <input
                id="username"
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-white/10 bg-black/50 px-3 py-2 text-sm text-white placeholder-zinc-600 outline-none transition focus:border-sky-400/60 focus:ring-2 focus:ring-sky-400/15"
                placeholder="admin"
              />
            </div>

            {mode === 'register' && (
              <div>
                <label htmlFor="email" className="block text-xs font-medium text-zinc-300">
                  Email
                </label>
                <input
                  id="email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-white/10 bg-black/50 px-3 py-2 text-sm text-white placeholder-zinc-600 outline-none transition focus:border-sky-400/60 focus:ring-2 focus:ring-sky-400/15"
                  placeholder="you@example.com"
                />
              </div>
            )}

            <div>
              <label htmlFor="password" className="block text-xs font-medium text-zinc-300">
                Password
              </label>
              <input
                id="password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-white/10 bg-black/50 px-3 py-2 text-sm text-white placeholder-zinc-600 outline-none transition focus:border-sky-400/60 focus:ring-2 focus:ring-sky-400/15"
                placeholder="••••••••"
              />
            </div>

            {error && (
              <div
                role="alert"
                className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300"
              >
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-white px-4 py-2.5 text-sm font-semibold text-zinc-950 transition hover:bg-zinc-200 disabled:opacity-50"
            >
              <span>{loading ? 'Working...' : mode === 'login' ? 'Sign in' : 'Create account'}</span>
              {!loading && <ArrowRight className="h-4 w-4" />}
            </button>
          </form>

          <div className="mt-6 border-t border-white/[0.06] pt-4 text-center text-xs text-zinc-500">
            {mode === 'login' ? (
              <>
                No account yet?{' '}
                <button
                  type="button"
                  onClick={() => {
                    setError(null)
                    setMode('register')
                  }}
                  className="font-medium text-zinc-200 hover:text-white hover:underline"
                >
                  Register
                </button>
              </>
            ) : (
              <>
                Already have an account?{' '}
                <button
                  type="button"
                  onClick={() => {
                    setError(null)
                    setMode('login')
                  }}
                  className="font-medium text-zinc-200 hover:text-white hover:underline"
                >
                  Sign in
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
