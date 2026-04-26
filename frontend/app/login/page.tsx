"use client";

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Brain, ArrowRight, Loader2, AlertCircle } from 'lucide-react';
import { ThemeToggle } from '@/components/theme-toggle';
import { signInWithPassword } from '@/lib/supabase';

export default function LoginPage() {
  const router = useRouter();
  const [redirectPath, setRedirectPath] = useState<string>('/dashboard')
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const qp = new URLSearchParams(window.location.search)
      const r = qp.get('redirect') || '/dashboard'
      setRedirectPath(r)
    }
  }, [])
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [localError, setLocalError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError('');
    setIsSubmitting(true);

    try {
      // Use Supabase authentication (Email/Password)
      const session = await signInWithPassword(email, password);
      // Persist the access token via server-side session cookie (Phase 3)
      const token = session?.access_token;
      if (token) {
        await fetch('/api/auth/set-session', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ token }),
        })
        // Do not rely on localStorage for auth in production-grade session management
        // If you need a quick UX, you may still keep a non-critical client state here
      }
      router.push(redirectPath);
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : 'Login failed. Please check your credentials.');
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col relative overflow-hidden">
      {/* Mini header */}
      <header className="fixed top-0 left-0 right-0 z-50">
        <div className="glass-strong mx-auto border-b border-border/30">
          <div className="mx-auto flex max-w-6xl items-center justify-between px-3 sm:px-4 py-3">
            <div className="flex items-center gap-2">
              <Link href="/" className="flex items-center gap-2">
                <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-emerald-500 to-cyan-500 shadow-sm">
                  <span className="text-xs font-bold text-white">D</span>
                </div>
                <span className="text-sm font-semibold tracking-tight">Drift</span>
              </Link>
            </div>
            <div className="flex items-center gap-2 sm:gap-4">
              <ThemeToggle />
              <Link href="/onboarding">
                <button className="rounded-full bg-gradient-to-r from-emerald-500 to-cyan-500 px-4 py-1.5 text-sm font-medium text-white shadow-sm shadow-emerald-500/20 hover:shadow-md hover:shadow-emerald-500/25 transition-all">
                  Get Started
                </button>
              </Link>
            </div>
          </div>
        </div>
      </header>

      <div 
        className="absolute inset-0 bg-background"
        style={{
          backgroundImage: `
            radial-gradient(ellipse 80% 50% at 50% -20%, hsl(160 70% 55% / 0.08) 0%, transparent 50%),
            radial-gradient(ellipse 60% 40% at 80% 100%, hsl(230 70% 65% / 0.06) 0%, transparent 50%)
          `
        }}
      />
      <div className="absolute inset-0 opacity-30" style={{
        backgroundImage: `
          linear-gradient(hsl(var(--border) / 0.3) 1px, transparent 1px),
          linear-gradient(90deg, hsl(var(--border) / 0.3) 1px, transparent 1px)
        `,
        backgroundSize: '40px 40px'
      }} />
      
      <div className="relative flex-1 flex items-center justify-center p-4">
        <div className="w-full max-w-md animate-scale-in">
          <div className="text-center mb-10">
            <div className="inline-flex items-center justify-center w-20 h-20 rounded-[2rem] bg-gradient-to-br from-emerald-500 to-cyan-500 shadow-2xl shadow-emerald-500/20 mb-6 group hover:scale-110 transition-transform duration-500">
              <Brain className="w-10 h-10 text-white" />
            </div>
            <h1 className="text-4xl font-black tracking-tighter gradient-text">Drift</h1>
            <p className="text-muted-foreground mt-3 font-medium">
              Sign in to your dashboard
            </p>
          </div>

          <div className="premium-card glass-strong p-8 sm:p-10">
            {localError && (
              <div className="flex items-center gap-3 p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 mb-8 animate-shake">
                <AlertCircle className="w-5 h-5 flex-shrink-0" />
                <span className="text-sm font-semibold">{localError}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="space-y-2">
                <label htmlFor="email" className="text-xs font-bold text-muted-foreground/60 uppercase tracking-widest px-1">
                  Email Address
                </label>
                <input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="w-full px-5 py-4 bg-background/40 border border-border/20 rounded-xl text-foreground placeholder:text-muted-foreground/30 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary/40 transition-all duration-300"
                  placeholder="name@company.com"
                />
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label htmlFor="password" title="Password" className="text-xs font-bold text-muted-foreground/60 uppercase tracking-widest px-1">
                    Password
                  </label>
                  <Link href="/forgot-password" className="text-[10px] font-bold text-primary hover:underline px-1 uppercase tracking-widest">
                    Forgot Password?
                  </Link>
                </div>
                <input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  className="w-full px-5 py-4 bg-background/40 border border-border/20 rounded-xl text-foreground placeholder:text-muted-foreground/30 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary/40 transition-all duration-300"
                  placeholder="••••••••"
                />
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-4 px-6 bg-primary text-primary-foreground font-black rounded-xl transition-all duration-500 hover:shadow-2xl hover:shadow-primary/20 hover:scale-[1.02] active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed uppercase tracking-widest text-xs"
              >
                {isSubmitting ? (
                  <div className="flex items-center justify-center gap-2">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>AUTHORIZING...</span>
                  </div>
                ) : (
                  <div className="flex items-center justify-center gap-2">
                    <span>SIGN IN</span>
                    <ArrowRight className="w-4 h-4" />
                  </div>
                )}
              </button>
            </form>

            <div className="relative my-8">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-border/20"></div>
              </div>
              <div className="relative flex justify-center text-xs uppercase tracking-widest font-black">
                <span className="bg-background/80 px-2 text-muted-foreground/50">Or continue with</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <button 
                type="button"
                className="flex items-center justify-center gap-2 py-3 px-4 bg-background/50 border border-border/20 rounded-xl hover:bg-background hover:border-primary/30 transition-all duration-300"
                onClick={() => alert("OAuth integration is disabled in local development mode.")}
              >
                <svg className="w-5 h-5" viewBox="0 0 24 24">
                  <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
                  <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                  <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
                  <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
                </svg>
                <span className="text-xs font-bold text-muted-foreground">Google</span>
              </button>

              <button 
                type="button"
                className="flex items-center justify-center gap-2 py-3 px-4 bg-background/50 border border-border/20 rounded-xl hover:bg-background hover:border-primary/30 transition-all duration-300"
                onClick={() => alert("OAuth integration is disabled in local development mode.")}
              >
                <svg className="w-5 h-5 text-foreground" fill="currentColor" viewBox="0 0 24 24">
                  <path fillRule="evenodd" d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.531 1.032 1.531 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z" clipRule="evenodd"/>
                </svg>
                <span className="text-xs font-bold text-muted-foreground">GitHub</span>
              </button>
            </div>

            <div className="mt-8 text-center pt-6 border-t border-border/10 space-y-4">
              <div>
                <span className="text-muted-foreground text-xs font-black tracking-widest uppercase">
                  NEW TO DARPAN?{' '}
                </span>
                <button
                  onClick={() => router.push('/signup')}
                  className="text-primary text-xs font-black tracking-widest transition-all duration-300 uppercase underline-offset-4 hover:underline"
                >
                  CREATE ACCOUNT
                </button>
              </div>

              <div>
                <button
                  onClick={() => router.push('/dashboard')}
                  className="text-muted-foreground hover:text-primary text-[10px] font-black tracking-widest transition-all duration-300 uppercase underline-offset-4 hover:underline"
                >
                  ACCESS DEMO MODE
                </button>
              </div>
            </div>
          </div>

          <div className="text-center mt-12 pb-8">
            <Link
              href="/"
              className="group inline-flex items-center gap-2 text-muted-foreground hover:text-foreground transition-all duration-300 text-xs font-bold tracking-widest uppercase"
            >
              <span className="group-hover:-translate-x-1 transition-transform">←</span>
              BACK TO HOME
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
