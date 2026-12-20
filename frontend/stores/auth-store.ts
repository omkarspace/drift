'use client'

import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { env } from '@/lib/env'

export interface AuthUser {
  id: string
  username: string
  email: string
  role: string
  full_name?: string
}

interface AuthState {
  accessToken: string | null
  refreshToken: string | null
  user: AuthUser | null
  isAuthenticated: boolean
  setSession: (params: {
    accessToken: string
    refreshToken?: string | null
    user?: AuthUser | null
  }) => void
  setUser: (user: AuthUser | null) => void
  clearSession: () => void
  refreshSession: () => Promise<string | null>
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      accessToken: null,
      refreshToken: null,
      user: null,
      isAuthenticated: false,

      setSession: ({ accessToken, refreshToken = null, user = null }) => {
        set({
          accessToken,
          refreshToken: refreshToken ?? get().refreshToken,
          user: user ?? get().user,
          isAuthenticated: Boolean(accessToken),
        })
      },

      setUser: (user) => set({ user }),

      clearSession: () => {
        set({
          accessToken: null,
          refreshToken: null,
          user: null,
          isAuthenticated: false,
        })
      },

      refreshSession: async () => {
        const currentRefresh = get().refreshToken
        if (!currentRefresh) {
          get().clearSession()
          return null
        }

        try {
          const res = await fetch(`${env.NEXT_PUBLIC_API_URL}/api/v1/auth/refresh`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ refresh_token: currentRefresh }),
          })

          if (!res.ok) {
            get().clearSession()
            return null
          }

          const data = await res.json()
          const nextAccess: string = data.access_token
          const nextRefresh: string | null = data.refresh_token ?? currentRefresh
          get().setSession({ accessToken: nextAccess, refreshToken: nextRefresh })
          return nextAccess
        } catch {
          get().clearSession()
          return null
        }
      },
    }),
    {
      name: 'darpan-auth-v1',
      partialize: (state) => ({
        accessToken: state.accessToken,
        refreshToken: state.refreshToken,
        user: state.user,
        isAuthenticated: state.isAuthenticated,
      }),
    }
  )
)
