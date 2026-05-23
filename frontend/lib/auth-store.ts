"use client"

import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { removeToken, getToken, setToken } from '@/lib/cookie'

const SESSION_TIMEOUT_MS = 30 * 60 * 1000 
const TOKEN_REFRESH_THRESHOLD_MS = 5 * 60 * 1000 

interface AuthState {
  token: string | null
  expiresAt: number | null
  lastActivity: number
  isAuthenticated: boolean
  login: (token: string, expiresIn?: number) => void
  logout: () => void
  refreshIfNeeded: () => Promise<boolean>
  checkSession: () => boolean
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      token: null,
      expiresAt: null,
      lastActivity: Date.now(),
      isAuthenticated: false,

      login: (token: string, expiresIn = SESSION_TIMEOUT_MS) => {
        const expiresAt = Date.now() + expiresIn
        set({ 
          token, 
          expiresAt, 
          lastActivity: Date.now(), 
          isAuthenticated: true 
        })
        setToken(token)
      },

      logout: () => {
        set({ 
          token: null, 
          expiresAt: null, 
          lastActivity: Date.now(), 
          isAuthenticated: false 
        })
        removeToken()
      },

      refreshIfNeeded: async () => {
        const { token, expiresAt } = get()
        if (!token || !expiresAt) return false
        
        const now = Date.now()
        const timeUntilExpiry = expiresAt - now
        
        if (timeUntilExpiry < TOKEN_REFRESH_THRESHOLD_MS) {
          try {
            const res = await fetch('/api/auth/refresh', {
              method: 'POST',
              headers: { 
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
              }
            })
            if (res.ok) {
              const data = await res.json()
              get().login(data.token, data.expiresIn * 1000)
              return true
            }
          } catch {
            get().logout()
            return false
          }
        }
        return false
      },

      checkSession: () => {
        const { token, expiresAt, lastActivity } = get()
        if (!token || !expiresAt) return false
        
        const now = Date.now()
        if (now > expiresAt || (now - lastActivity > SESSION_TIMEOUT_MS)) {
          get().logout()
          return false
        }
        
        set({ lastActivity: now })
        return true
      },
    }),
    {
      name: 'darpan-auth',
      partialize: (state) => ({
        token: state.token,
        expiresAt: state.expiresAt,
      }),
    }
  )
)


export function useAuthGuard(router: any) {
  const { checkSession, isAuthenticated, logout, refreshIfNeeded } = useAuthStore()

  if (typeof window === 'undefined') return

  const check = async () => {
    const valid = checkSession()
    if (!valid) {
      logout()
      router.replace('/sign-in')
      return false
    }
    
    await refreshIfNeeded()
    return true
  }

  if (!isAuthenticated) {
    const storedToken = getToken()
    if (!storedToken) {
      router.replace('/sign-in')
      return
    }
  }

  return { checkSession: check, logout, refreshIfNeeded }
}


export function ActivityTracker({ children }: { children: React.ReactNode }) {
  const { refreshIfNeeded } = useAuthStore()

  if (typeof window === 'undefined') return <>{children}</>

  useEffect(() => {
    const events = ['mousedown', 'keydown', 'scroll', 'touchstart']
    const handleActivity = () => {
      refreshIfNeeded()
    }

    events.forEach(event => {
      window.addEventListener(event, handleActivity)
    })

    const interval = setInterval(refreshIfNeeded, TOKEN_REFRESH_THRESHOLD_MS)

    return () => {
      events.forEach(event => {
        window.removeEventListener(event, handleActivity)
      })
      clearInterval(interval)
    }
  }, [refreshIfNeeded])

  return <>{children}</>
}

import { useEffect } from 'react'