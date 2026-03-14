"use client"

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react'
import { User } from '@supabase/supabase-js'
import {
  supabase,
  signInWithEmail,
  signUpWithEmail,
  signInWithOAuth,
  signInWithMagicLink,
  signOut as supabaseSignOut,
  getSession,
  getCurrentUser,
  onAuthStateChange,
  OAuthProvider,
  resetPassword,
  updatePassword,
} from './supabase'

// Extended user info that includes local app data
interface UserInfo {
  id: string
  email?: string
  username?: string
  is_admin?: boolean
  created_at?: string
}

interface AuthContextType {
  user: UserInfo | null
  supabaseUser: User | null
  isAuthenticated: boolean
  isLoading: boolean
  error: string | null
  login: (email: string, password: string) => Promise<void>
  loginWithOAuth: (provider: OAuthProvider) => Promise<void>
  loginWithMagicLink: (email: string) => Promise<void>
  signup: (email: string, password: string) => Promise<void>
  logout: () => Promise<void>
  resetPassword: (email: string) => Promise<void>
  updatePassword: (newPassword: string) => Promise<void>
  refreshUser: () => Promise<void>
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function SupabaseAuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserInfo | null>(null)
  const [supabaseUser, setSupabaseUser] = useState<User | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Convert Supabase user to app user info
  const convertToUserInfo = useCallback((sbUser: User | null): UserInfo | null => {
    if (!sbUser) return null
    const metadata = sbUser.user_metadata as Record<string, unknown> | null
    return {
      id: sbUser.id,
      email: sbUser.email,
      username: (metadata?.username as string) || sbUser.email?.split('@')[0],
      is_admin: (metadata?.is_admin as boolean) || false,
      created_at: sbUser.created_at,
    }
  }, [])

  // Fetch user data from backend API
  const fetchUserData = useCallback(async (accessToken: string) => {
    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'}/auth/me`, {
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
      })
      
      if (response.ok) {
        const userData = await response.json()
        return userData
      }
    } catch (err) {
      console.error('Failed to fetch user data from backend:', err)
    }
    return null
  }, [])

  // Initialize auth state
  useEffect(() => {
    const initAuth = async () => {
      try {
        // Check for existing session
        const session = await getSession()
        
        if (session?.user) {
          setSupabaseUser(session.user)
          setUser(convertToUserInfo(session.user))
          
          // Also try to fetch user data from backend
          const userData = await fetchUserData(session.access_token)
          if (userData) {
            setUser({ ...convertToUserInfo(session.user), ...userData })
          }
        }
      } catch (err) {
        console.error('Auth initialization error:', err)
      } finally {
        setIsLoading(false)
      }
    }

    initAuth()

    // Listen to auth state changes
    const { data: { subscription } } = onAuthStateChange(async (event, session) => {
      console.log('Auth state changed:', event, session?.user?.email)
      
      if (event === 'SIGNED_IN' && session?.user) {
        setSupabaseUser(session.user)
        setUser(convertToUserInfo(session.user))
        
        // Fetch user data from backend
        const userData = await fetchUserData(session.access_token)
        if (userData) {
          setUser({ ...convertToUserInfo(session.user), ...userData })
        }
      } else if (event === 'SIGNED_OUT') {
        setSupabaseUser(null)
        setUser(null)
      } else if (event === 'TOKEN_REFRESHED' && session?.user) {
        setSupabaseUser(session.user)
        setUser(convertToUserInfo(session.user))
      }
    })

    return () => {
      subscription.unsubscribe()
    }
  }, [convertToUserInfo, fetchUserData])

  const login = async (email: string, password: string) => {
    setError(null)
    setIsLoading(true)
    
    try {
      const { user: sbUser } = await signInWithEmail(email, password)
      
      if (sbUser) {
        setSupabaseUser(sbUser)
        setUser(convertToUserInfo(sbUser))
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Login failed'
      setError(message)
      throw err
    } finally {
      setIsLoading(false)
    }
  }

  const loginWithOAuth = async (provider: OAuthProvider) => {
    setError(null)
    
    try {
      const { url } = await signInWithOAuth(provider)
      
      // OAuth will redirect, so we don't need to set user here
      // The onAuthStateChange listener will handle it
      if (url) {
        window.location.href = url
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'OAuth login failed'
      setError(message)
      throw err
    }
  }

  const loginWithMagicLink = async (email: string) => {
    setError(null)
    
    try {
      // Magic link sent successfully
      // User will be signed in when they click the link
      await signInWithMagicLink(email)
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to send magic link'
      setError(message)
      throw err
    }
  }

  const signup = async (email: string, password: string) => {
    setError(null)
    setIsLoading(true)
    
    try {
      const { user: sbUser } = await signUpWithEmail(email, password, {
        metadata: {
          username: email.split('@')[0],
        },
      })
      
      // If email confirmation is required, user will be null
      // The user will be redirected to confirm their email
      if (sbUser) {
        setSupabaseUser(sbUser)
        setUser(convertToUserInfo(sbUser))
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Signup failed'
      setError(message)
      throw err
    } finally {
      setIsLoading(false)
    }
  }

  const logout = async () => {
    setError(null)
    setIsLoading(true)
    
    try {
      await supabaseSignOut()
      
      setSupabaseUser(null)
      setUser(null)
      
      // Clear any local storage
      localStorage.removeItem('ml-monitoring-auth')
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Logout failed'
      setError(message)
      throw err
    } finally {
      setIsLoading(false)
    }
  }

  const resetPasswordHandler = async (email: string) => {
    setError(null)
    
    try {
      await resetPassword(email)
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to send reset email'
      setError(message)
      throw err
    }
  }

  const updatePasswordHandler = async (newPassword: string) => {
    setError(null)
    
    try {
      const updatedUser = await updatePassword(newPassword)
      
      if (updatedUser) {
        setUser(convertToUserInfo(updatedUser))
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to update password'
      setError(message)
      throw err
    }
  }

  const refreshUser = async () => {
    try {
      const currentUser = await getCurrentUser()
      if (currentUser) {
        setSupabaseUser(currentUser)
        setUser(convertToUserInfo(currentUser))
      }
    } catch (err) {
      console.error('Failed to refresh user:', err)
    }
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        supabaseUser,
        isAuthenticated: !!user,
        isLoading,
        error,
        login,
        loginWithOAuth,
        loginWithMagicLink,
        signup,
        logout,
        resetPassword: resetPasswordHandler,
        updatePassword: updatePasswordHandler,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useSupabaseAuth() {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error('useSupabaseAuth must be used within a SupabaseAuthProvider')
  }
  return context
}

// Helper hook to get the access token
export function useAccessToken() {
  const { supabaseUser } = useSupabaseAuth()
  // Note: In a real implementation, you'd get this from the session
  // This is a placeholder - you might want to store the token in state
  return null // The token will be handled by Supabase client automatically
}

export default AuthContext
