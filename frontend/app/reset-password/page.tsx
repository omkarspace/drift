"use client";

import { useState, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Lock, ArrowRight, Loader2, AlertCircle, CheckCircle2 } from 'lucide-react';
import { ThemeToggle } from '@/components/theme-toggle';
import { api } from '@/lib/api';

function ResetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get('token');

  const [newPassword, setNewPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) {
      setError('Missing reset token. Please check your email link again.');
      return;
    }
    setError('');
    setIsSubmitting(true);

    try {
      await api.resetPassword(token, newPassword);
      setSuccess(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'The reset link is invalid or has expired.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (success) {
    return (
      <div className="text-center space-y-6">
        <div className="flex justify-center">
          <CheckCircle2 className="w-16 h-16 text-foreground" />
        </div>
        <div className="space-y-2">
          <h3 className="text-xl font-bold">Password Updated</h3>
          <p className="text-sm text-muted-foreground">
            Your password has been successfully changed.
          </p>
        </div>
        <button
          onClick={() => router.push('/login')}
          className="w-full py-4 px-6 bg-primary text-primary-foreground font-black rounded-xl transition-all hover:bg-primary/90 uppercase tracking-widest text-xs mt-4"
        >
          LOG IN NOW
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {error && (
        <div className="flex items-center gap-3 p-4 rounded-xl bg-destructive/10 border border-destructive/30 text-destructive mb-8 animate-shake">
          <AlertCircle className="w-5 h-5 flex-shrink-0" />
          <span className="text-sm font-semibold">{error}</span>
        </div>
      )}

      {!token && !error && (
        <div className="flex items-center gap-3 p-4 rounded-xl bg-secondary border border-border text-muted-foreground mb-8">
          <AlertCircle className="w-5 h-5 flex-shrink-0" />
          <span className="text-sm font-semibold">No reset token found in URL.</span>
        </div>
      )}

      <div className="space-y-2">
        <label htmlFor="newPassword" title="New Password" className="text-xs font-bold text-muted-foreground/60 uppercase tracking-widest px-1">
          New Password
        </label>
        <input
          id="newPassword"
          type="password"
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
          required
          minLength={8}
          className="w-full px-5 py-4 bg-background/40 border border-border/20 rounded-xl text-foreground placeholder:text-muted-foreground/30 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary/40 transition-all duration-300"
          placeholder="••••••••"
        />
      </div>

      <button
        type="submit"
        disabled={isSubmitting || !newPassword || !token}
        className="w-full py-4 px-6 bg-primary text-primary-foreground font-black rounded-xl transition-all duration-500 hover:shadow-2xl hover:shadow-primary/20 hover:scale-[1.02] active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed uppercase tracking-widest text-xs"
      >
        {isSubmitting ? (
          <div className="flex items-center justify-center gap-2">
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>SAVING...</span>
          </div>
        ) : (
          <div className="flex items-center justify-center gap-2">
            <span>SAVE NEW PASSWORD</span>
            <ArrowRight className="w-4 h-4" />
          </div>
        )}
      </button>
    </form>
  );
}

export default function ResetPasswordPage() {
  return (
    <div className="min-h-screen flex flex-col relative overflow-hidden">
      <header className="fixed top-0 left-0 right-0 z-50">
        <div className="bg-card border mx-auto border-b border-border/30">
          <div className="mx-auto flex max-w-6xl items-center justify-between px-3 sm:px-4 py-3">
            <div className="flex items-center gap-2">
              <Link href="/" className="flex items-center gap-2">
                <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-primary to-primary shadow-sm">
                  <span className="text-xs font-bold text-primary-foreground">D</span>
                </div>
                <span className="text-sm font-semibold tracking-tight">Darpan</span>
              </Link>
            </div>
            <div className="flex items-center gap-2 sm:gap-4">
              <ThemeToggle />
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
      
      <div className="relative flex-1 flex items-center justify-center p-4">
        <div className="w-full max-w-md animate-scale-in">
          <div className="text-center mb-10">
            <div className="inline-flex items-center justify-center w-20 h-20 rounded-[2rem] bg-gradient-to-br from-primary to-primary shadow-2xl shadow-sm mb-6 transition-transform duration-500">
              <Lock className="w-10 h-10 text-primary-foreground" />
            </div>
            <h1 className="text-4xl font-black tracking-tighter text-foreground">New Password</h1>
            <p className="text-muted-foreground mt-3 font-medium px-4">
              Enter your new secure password below to regain access.
            </p>
          </div>

          <div className="bg-card border bg-card border p-8 sm:p-10">
            <Suspense fallback={
              <div className="flex justify-center p-8">
                <Loader2 className="w-8 h-8 animate-spin text-primary" />
              </div>
            }>
              <ResetPasswordForm />
            </Suspense>

            <div className="mt-8 text-center pt-6 border-t border-border/10">
              <Link 
                href="/login"
                className="text-muted-foreground hover:text-primary text-xs font-black tracking-widest transition-all duration-300 uppercase underline-offset-4 hover:underline"
              >
                RETURN TO LOGIN
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
