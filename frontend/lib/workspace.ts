// Lightweight workspace context utilities (client-side only)
// Stores and retrieves the current workspace in localStorage

const WORKSPACE_KEY = 'workspace_id'

export function getCurrentWorkspace(): string | null {
  if (typeof window === 'undefined') return null
  return localStorage.getItem(WORKSPACE_KEY)
}

export function setCurrentWorkspace(workspaceId: string): void {
  if (typeof window === 'undefined') return
  localStorage.setItem(WORKSPACE_KEY, workspaceId)
}

export function clearCurrentWorkspace(): void {
  if (typeof window === 'undefined') return
  localStorage.removeItem(WORKSPACE_KEY)
}
