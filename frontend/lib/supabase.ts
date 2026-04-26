// Supabase client integration for the Next.js frontend
// This module provides a singleton Supabase client and small helpers
// to perform authentication-related actions from the frontend.

import { createClient } from '@supabase/supabase-js'
import type { Session, User } from '@supabase/supabase-js'

// Read from environment variables exposed to the browser
const SUPABASE_URL = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? '').toString()
const SUPABASE_ANON_KEY = (process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? '').toString()

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY)

export type SupabaseSession = Session
export type SupabaseUser = User

// Sign in with email + password (Email/Password login)
export async function signInWithPassword(email: string, password: string): Promise<SupabaseSession> {
  const { data, error } = await supabase.auth.signInWithPassword({ email, password })
  if (error) throw error
  return data?.session as SupabaseSession
}

// Sign up with email + password (and optional profile data)
export async function signUpWithEmail(email: string, password: string, username?: string, fullName?: string): Promise<{ user: SupabaseUser | null; session: SupabaseSession | null }> {
  const { data, error } = await supabase.auth.signUp({ email, password, options: { data: { username, full_name: fullName } } })
  if (error) throw error
  return { user: data?.user ?? null, session: data?.session ?? null }
}

// Sign out
export async function signOut(): Promise<void> {
  const { error } = await supabase.auth.signOut()
  if (error) throw error
}

// Get current session (if any)
export async function getCurrentSession(): Promise<SupabaseSession | null> {
  const { data, error } = await supabase.auth.getSession()
  if (error) return null
  return data?.session ?? null
}
