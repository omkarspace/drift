"use client";

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Brain, Lock, Mail, ArrowRight, Loader2, AlertCircle, Github, Chrome, Link, Eye, EyeOff } from 'lucide-react';
import { useSupabaseAuth } from '@/lib/supabase-auth-context';
import { OAuthProvider } from '@/lib/supabase';

export default function LoginPage() {
  const router = useRouter();
  const { login, loginWithOAuth, loginWithMagicLink, signup, isLoading, error } = useSupabaseAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [localError, setLocalError] = useState('');
  const [isSignUp, setIsSignUp] = useState(false);
  const [showMagicLink, setShowMagicLink] = useState(false);
  const [magicLinkSent, setMagicLinkSent] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError('');
    setIsSubmitting(true);

    try {
      if (isSignUp) {
        await signup(email, password);
        // For signup, show a message or redirect
        setLocalError('Check your email to confirm your account!');
      } else {
        await login(email, password);
        router.push('/dashboard');
      }
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : 'Login failed');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleOAuthLogin = async (provider: OAuthProvider) => {
    setLocalError('');
    try {
      await loginWithOAuth(provider);
      // OAuth will redirect to the provider
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : 'OAuth login failed');
    }
  };

  const handleMagicLink = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError('');
    setIsSubmitting(true);

    try {
      await loginWithMagicLink(email);
      setMagicLinkSent(true);
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : 'Failed to send magic link');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center relative overflow-hidden">
      {/* Background - Midnight Observatory theme */}
      <div 
        className="absolute inset-0 bg-background"
        style={{
          backgroundImage: `
            radial-gradient(ellipse 80% 50% at 50% -20%, hsl(190 100% 60% / 0.08) 0%, transparent 50%),
            radial-gradient(ellipse 60% 40% at 80% 100%, hsl(270 70% 65% / 0.06) 0%, transparent 50%)
          `
        }}
      />
      {/* Grid pattern overlay */}
      <div className="absolute inset-0 opacity-30" style={{
        backgroundImage: `
          linear-gradient(hsl(var(--border) / 0.3) 1px, transparent 1px),
          linear-gradient(90deg, hsl(var(--border) / 0.3) 1px, transparent 1px)
        `,
        backgroundSize: '40px 40px'
      }} />
      
      <div className="relative w-full max-w-md px-4">
        {/* Logo */}
        <div className="text-center mb-8 animate-observatory-reveal">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-primary to-primary/60 shadow-lg shadow-primary/30 mb-4 group-hover:shadow-primary/50 group-hover:scale-105 transition-all">
            <Brain className="w-8 h-8 text-background" />
          </div>
          <h1 className="text-3xl font-bold font-display text-foreground">Drift</h1>
          <p className="text-muted-foreground mt-2">
            {showMagicLink 
              ? 'Enter your email for a magic link' 
              : isSignUp 
                ? 'Create your account' 
                : 'Sign in to your dashboard'
            }
          </p>
        </div>

        {/* Login Card */}
        <div className="animate-observatory-reveal delay-200 bg-card/60 backdrop-blur-xl rounded-2xl border border-border/50 shadow-2xl p-8 card-glow">
          {/* Error Alert */}
          {(localError || error) && (
            <div className="flex items-center gap-2 p-4 rounded-lg bg-destructive/20 border border-destructive/30 text-destructive-foreground mb-6">
              <AlertCircle className="w-5 h-5 flex-shrink-0" />
              <span className="text-sm">{localError || error}</span>
            </div>
          )}

          {/* Magic Link Sent Confirmation */}
          {magicLinkSent && (
            <div className="flex items-center gap-2 p-4 rounded-lg bg-success/20 border border-success/30 text-success-foreground mb-6">
              <Link className="w-5 h-5 flex-shrink-0" />
              <span className="text-sm">Check your email for the magic link!</span>
            </div>
          )}

          {!showMagicLink ? (
            <>
              {/* OAuth Buttons */}
              <div className="space-y-3 mb-6">
                <button
                  type="button"
                  onClick={() => handleOAuthLogin('google')}
                  disabled={isSubmitting}
                  aria-label="Sign in with Google"
                  className="w-full flex items-center justify-center gap-3 py-4 px-4 min-h-[44px] bg-primary/10 hover:bg-primary/20 border border-primary/30 rounded-lg text-primary font-medium transition-all hover:scale-[1.02] disabled:opacity-50 focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 focus:ring-offset-background"
                >
                  <Chrome className="w-5 h-5" />
                  Continue with Google
                </button>
                <button
                  type="button"
                  onClick={() => handleOAuthLogin('github')}
                  disabled={isSubmitting}
                  aria-label="Sign in with GitHub"
                  className="w-full flex items-center justify-center gap-3 py-4 px-4 min-h-[44px] bg-secondary/10 hover:bg-secondary/20 border border-secondary/30 rounded-lg text-secondary-foreground font-medium transition-all hover:scale-[1.02] disabled:opacity-50 focus:outline-none focus:ring-2 focus:ring-secondary focus:ring-offset-2 focus:ring-offset-background"
                >
                  <Github className="w-5 h-5" />
                  Continue with GitHub
                </button>
              </div>

              {/* Divider */}
              <div className="relative my-6">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-border/30"></div>
                </div>
                <div className="relative flex justify-center text-sm">
                  <span className="px-4 bg-transparent text-muted-foreground">or continue with email</span>
                </div>
              </div>

              {/* Email Form */}
              <form onSubmit={handleSubmit} className="space-y-5">
                {/* Email */}
                <div>
                  <label htmlFor="email" className="block text-sm font-medium text-foreground mb-2">
                    Email
                  </label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                    <input
                      id="email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                      className="w-full pl-11 pr-4 py-3 bg-card/50 border border-border/60 rounded-lg text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary/30 transition-all"
                      placeholder="Enter your email"
                    />
                  </div>
                </div>

                {/* Password */}
                <div>
                  <label htmlFor="password" className="block text-sm font-medium text-foreground mb-2">
                    Password
                  </label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                    <input
                      id="password"
                      type={showPassword ? "text" : "password"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      className="w-full pl-11 pr-11 py-3 bg-card/50 border border-border/60 rounded-lg text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary/30 transition-all"
                      placeholder={isSignUp ? 'Create a password' : 'Enter your password'}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-muted-foreground hover:text-foreground transition-colors"
                      aria-label={showPassword ? "Hide password" : "Show password"}
                    >
                      {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                    </button>
                  </div>
                </div>

                {/* Submit Button */}
                <button
                  type="submit"
                  disabled={isSubmitting || isLoading}
                  aria-label={isSignUp ? "Create account" : "Sign in"}
                  className="w-full flex items-center justify-center gap-2 py-4 px-4 min-h-[44px] bg-primary text-primary-foreground font-semibold rounded-lg transition-all duration-200 hover:bg-primary/90 hover:scale-[1.02] shadow-glow-primary disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 focus:ring-offset-background"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin" />
                      {isSignUp ? 'Creating account...' : 'Signing in...'}
                    </>
                  ) : (
                    <>
                      {isSignUp ? 'Create Account' : 'Sign In'}
                      <ArrowRight className="w-5 h-5" />
                    </>
                  )}
                </button>
              </form>

              {/* Toggle Sign Up / Forgot Password */}
              <div className="mt-4 text-center space-y-2">
                <button
                  type="button"
                  onClick={() => setIsSignUp(!isSignUp)}
                  className="text-primary hover:text-primary/80 text-sm transition-colors"
                >
                  {isSignUp 
                    ? 'Already have an account? Sign in' 
                    : "Don't have an account? Sign up"
                  }
                </button>
                <div>
                  <button
                    type="button"
                    onClick={() => setShowMagicLink(true)}
                    className="text-muted-foreground hover:text-foreground text-sm transition-colors"
                  >
                    Use magic link instead
                  </button>
                </div>
              </div>
            </>
          ) : (
            // Magic Link Form
            <form onSubmit={handleMagicLink} className="space-y-5">
              {/* Email for Magic Link */}
              <div>
                <label htmlFor="magic-email" className="block text-sm font-medium text-foreground mb-2">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                  <input
                    id="magic-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    className="w-full pl-11 pr-4 py-3 bg-card/50 border border-border/60 rounded-lg text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary/30 transition-all"
                    placeholder="Enter your email"
                  />
                </div>
              </div>

              {/* Send Magic Link Button */}
              <button
                type="submit"
                disabled={isSubmitting || isLoading}
                className="w-full flex items-center justify-center gap-2 py-3 px-4 bg-primary text-primary-foreground font-semibold rounded-lg transition-all duration-200 hover:bg-primary/90 hover:scale-[1.02] shadow-glow-primary disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    Sending...
                  </>
                ) : (
                  <>
                    Send Magic Link
                    <Link className="w-5 h-5" />
                  </>
                )}
              </button>

              {/* Back to Password Login */}
              <div className="mt-4 text-center">
                <button
                  type="button"
                  onClick={() => {
                    setShowMagicLink(false);
                    setMagicLinkSent(false);
                  }}
                  className="text-muted-foreground hover:text-foreground text-sm transition-colors"
                >
                  ← Back to password login
                </button>
              </div>
            </form>
          )}
        </div>

        {/* Back to Home */}
        <div className="text-center mt-6 animate-observatory-reveal delay-300">
          <a
            href="/"
            className="text-muted-foreground hover:text-foreground transition-colors text-sm"
          >
            ← Back to Home
          </a>
        </div>
      </div>
    </div>
  );
}
