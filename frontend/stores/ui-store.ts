'use client'

import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export type TimeRange = '1h' | '24h' | '7d' | '30d'

interface UIState {
  sidebarOpen: boolean
  activeWorkspaceId: string
  timeRange: TimeRange
  setSidebarOpen: (open: boolean) => void
  toggleSidebar: () => void
  setActiveWorkspaceId: (workspaceId: string) => void
  setTimeRange: (range: TimeRange) => void
}

export const useUIStore = create<UIState>()(
  persist(
    (set) => ({
      sidebarOpen: true,
      activeWorkspaceId: 'default',
      timeRange: '24h',

      setSidebarOpen: (open) => set({ sidebarOpen: open }),
      toggleSidebar: () => set((s) => ({ sidebarOpen: !s.sidebarOpen })),
      setActiveWorkspaceId: (activeWorkspaceId) => set({ activeWorkspaceId }),
      setTimeRange: (timeRange) => set({ timeRange }),
    }),
    {
      name: 'darpan-ui-v1',
      partialize: (state) => ({
        activeWorkspaceId: state.activeWorkspaceId,
        timeRange: state.timeRange,
      }),
    }
  )
)
