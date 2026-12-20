'use client'

import React, { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowRight, Layers } from 'lucide-react'
import { apiClient, ApiClientError } from '@/lib/api-client'
import { useAuthStore } from '@/stores/auth-store'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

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
    <div className="flex min-h-screen flex-col items-center justify-center bg-background px-6 text-foreground">
      <div className="w-full max-w-sm">
        <div className="mb-6 flex items-center justify-between px-1">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm">
              <Layers className="h-4 w-4" />
            </span>
            <span className="text-sm font-semibold tracking-tight">darpan</span>
          </Link>
          <Badge variant="outline" className="font-mono text-[10px]">
            self-hosted
          </Badge>
        </div>

        <Card className="shadow-md">
          <CardHeader>
            <CardTitle className="text-xl">
              {mode === 'login' ? 'Sign in to Darpan' : 'Create an account'}
            </CardTitle>
            <CardDescription>
              Authenticates against your local API using HS256 JWT.
            </CardDescription>
          </CardHeader>

          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="username">Username</Label>
                <Input
                  id="username"
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="demo_user"
                />
              </div>

              {mode === 'register' && (
                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                  />
                </div>
              )}

              <div className="space-y-2">
                <Label htmlFor="password">Password</Label>
                <Input
                  id="password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                />
              </div>

              {error && (
                <div
                  role="alert"
                  className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive"
                >
                  {error}
                </div>
              )}

              <Button type="submit" disabled={loading} className="w-full gap-2 rounded-full">
                <span>
                  {loading ? 'Working...' : mode === 'login' ? 'Sign in' : 'Create account'}
                </span>
                {!loading && <ArrowRight className="h-4 w-4" />}
              </Button>
            </form>
          </CardContent>

          <CardFooter className="justify-center border-t border-border pt-4 text-xs text-muted-foreground">
            {mode === 'login' ? (
              <>
                No account yet?&nbsp;
                <button
                  type="button"
                  onClick={() => {
                    setError(null)
                    setMode('register')
                  }}
                  className="font-medium text-foreground hover:underline"
                >
                  Register
                </button>
              </>
            ) : (
              <>
                Already have an account?&nbsp;
                <button
                  type="button"
                  onClick={() => {
                    setError(null)
                    setMode('login')
                  }}
                  className="font-medium text-foreground hover:underline"
                >
                  Sign in
                </button>
              </>
            )}
          </CardFooter>
        </Card>
      </div>
    </div>
  )
}
