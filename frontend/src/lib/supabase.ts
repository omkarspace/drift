/**
 * Supabase Client Configuration
 * Initializes the Supabase client for authentication and database access
 */

import { createClient, SupabaseClient, User, Session, AuthError } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || ''
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || ''

// Validate environment variables
const isSupabaseConfigured = !!(supabaseUrl && supabaseAnonKey && supabaseUrl !== 'https://placeholder.supabase.co')

if (!isSupabaseConfigured) {
  console.warn(
    'Supabase environment variables are not set. Using mock client for build. Configure NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in your .env file for full functionality.'
  )
}

// Create Supabase client only if configured, otherwise create a mock
let supabase: SupabaseClient;

if (isSupabaseConfigured) {
  supabase = createClient(supabaseUrl, supabaseAnonKey, {
    auth: {
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: true,
      storageKey: 'ml-monitoring-auth',
      storage: typeof window !== 'undefined' ? window.localStorage : undefined,
    },
  });
} else {
  // Create a mock client for build time when Supabase is not configured
  // This allows the build to succeed while showing a warning to users
  supabase = createClient('https://placeholder.supabase.co', 'placeholder', {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
      detectSessionInUrl: false,
    },
  });
}

// Type definitions for Supabase user
export interface SupabaseUser {
  id: string
  email?: string
  email_confirmed_at?: string
  created_at?: string
  last_sign_in_at?: string
  app_metadata?: {
    provider?: string
    [key: string]: unknown
  }
  user_metadata?: {
    [key: string]: unknown
  }
  aud?: string
  role?: string
}

// Type for session
export interface SupabaseSession {
  access_token: string
  refresh_token: string
  expires_in: number
  expires_at?: number
  token_type: string
  user: SupabaseUser
}

// OAuth provider type
export type OAuthProvider = 'google' | 'github' | 'azure' | 'bitbucket' | 'discord' | 'facebook' | 'twitch' | 'twitter'

/**
 * Sign in with email and password
 */
export async function signInWithEmail(email: string, password: string): Promise<{ user: User; session: Session }> {
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  })
  
  if (error) throw error
  if (!data.user || !data.session) {
    throw new Error('Login failed - no user or session returned')
  }
  return { user: data.user, session: data.session }
}

/**
 * Sign up with email and password
 */
export async function signUpWithEmail(
  email: string, 
  password: string, 
  options?: {
    emailRedirectTo?: string
    metadata?: Record<string, unknown>
  }
): Promise<{ user: User | null; session: Session | null }> {
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      emailRedirectTo: options?.emailRedirectTo || (typeof window !== 'undefined' ? `${window.location.origin}/auth/callback` : ''),
      data: options?.metadata,
    },
  })
  
  if (error) throw error
  return { user: data.user, session: data.session }
}

/**
 * Sign in with OAuth provider
 */
export async function signInWithOAuth(provider: OAuthProvider, options?: {
  redirectTo?: string
  scopes?: string
}): Promise<{ provider: OAuthProvider; url: string }> {
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider,
    options: {
      redirectTo: options?.redirectTo || (typeof window !== 'undefined' ? `${window.location.origin}/auth/callback` : ''),
      scopes: options?.scopes,
    },
  })
  
  if (error) throw error
  if (!data.url) {
    throw new Error('OAuth failed - no URL returned')
  }
  return { provider, url: data.url }
}

/**
 * Sign in with magic link
 */
export async function signInWithMagicLink(email: string, options?: {
  redirectTo?: string
}): Promise<{ user: null; session: null }> {
  const { data, error } = await supabase.auth.signInWithOtp({
    email,
    options: {
      emailRedirectTo: options?.redirectTo || (typeof window !== 'undefined' ? `${window.location.origin}/auth/callback` : ''),
    },
  })
  
  if (error) throw error
  return { user: null, session: null }
}

/**
 * Sign out current user
 */
export async function signOut(): Promise<void> {
  const { error } = await supabase.auth.signOut()
  if (error) throw error
}

/**
 * Get current session
 */
export async function getSession(): Promise<Session | null> {
  const { data, error } = await supabase.auth.getSession()
  if (error) throw error
  return data.session
}

/**
 * Get current user
 */
export async function getCurrentUser(): Promise<User | null> {
  const { data, error } = await supabase.auth.getUser()
  if (error) throw error
  return data.user
}

/**
 * Refresh session
 */
export async function refreshSession(): Promise<Session | null> {
  const { data, error } = await supabase.auth.refreshSession()
  if (error) throw error
  return data.session
}

/**
 * Reset password for email
 */
export async function resetPassword(email: string): Promise<{ user: null; session: null }> {
  const { data, error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: typeof window !== 'undefined' ? `${window.location.origin}/auth/update-password` : '',
  })
  
  if (error) throw error
  return { user: null, session: null }
}

/**
 * Update user password
 */
export async function updatePassword(newPassword: string): Promise<User> {
  const { data, error } = await supabase.auth.updateUser({
    password: newPassword,
  })
  
  if (error) throw error
  if (!data.user) {
    throw new Error('Password update failed - no user returned')
  }
  return data.user
}

/**
 * Update user metadata
 */
export async function updateUserMetadata(metadata: Record<string, unknown>): Promise<User> {
  const { data, error } = await supabase.auth.updateUser({
    data: metadata,
  })
  
  if (error) throw error
  if (!data.user) {
    throw new Error('User update failed - no user returned')
  }
  return data.user
}

/**
 * Listen to auth state changes
 */
export function onAuthStateChange(callback: (event: string, session: Session | null) => void): { data: { subscription: { unsubscribe: () => void } } } {
  return supabase.auth.onAuthStateChange(callback)
}

/**
 * Exchange code for session (used in OAuth callback)
 */
export async function exchangeCodeForSession(code: string): Promise<{ user: User; session: Session }> {
  const { data, error } = await supabase.auth.exchangeCodeForSession(code)
  if (error) throw error
  if (!data.user || !data.session) {
    throw new Error('Code exchange failed - no user or session returned')
  }
  return { user: data.user, session: data.session }
}

export default supabase
export { supabase }
