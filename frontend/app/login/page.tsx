"use client";

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Brain, ArrowRight, Loader2, AlertCircle } from 'lucide-react';
import { ThemeToggle } from '@/components/theme-toggle';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [localError, setLocalError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError('');
    setIsSubmitting(true);

    try {
      router.push('/dashboard');
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : 'Login failed');
    } finally {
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
                <label htmlFor="password" title="Password" className="text-xs font-bold text-muted-foreground/60 uppercase tracking-widest px-1">
                  Password
                </label>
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

            <div className="mt-8 text-center pt-6 border-t border-border/10">
              <button
                onClick={() => router.push('/dashboard')}
                className="text-muted-foreground hover:text-primary text-xs font-black tracking-widest transition-all duration-300 uppercase underline-offset-4 hover:underline"
              >
                ACCESS DEMO MODE
              </button>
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