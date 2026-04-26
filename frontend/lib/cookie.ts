// Tiny helper to persist auth token in a browser cookie for SSR guards
export function setAuthCookie(token: string | null) {
  if (typeof document === 'undefined') return
  if (!token) {
    // Clear cookie
    document.cookie = 'drift_auth_token=; Path=/; Max-Age=0; SameSite=Lax'
    return
  }
  const expires = new Date()
  expires.setTime(expires.getTime() + 24 * 60 * 60 * 1000) // 24 hours
  document.cookie = `drift_auth_token=${token}; Path=/; Expires=${expires.toUTCString()}; SameSite=Lax`
}

// Workspace cookie helpers
export function setWorkspaceCookie(workspaceId: string | null) {
  if (typeof document === 'undefined') return
  if (!workspaceId) {
    document.cookie = 'drift_workspace_id=; Path=/; Max-Age=0; SameSite=Lax'
    return
  }
  const expires = new Date()
  expires.setTime(expires.getTime() + 24 * 60 * 60 * 1000)
  document.cookie = `drift_workspace_id=${workspaceId}; Path=/; Expires=${expires.toUTCString()}; SameSite=Lax`
}
