// Tiny helper to persist auth token in a browser cookie for SSR guards
const TOKEN_KEY = 'drift_auth_token'
const WORKSPACE_KEY = 'drift_workspace_id'

export function getToken(): string | null {
  if (typeof document === 'undefined') return null
  const cookies = document.cookie.split('; ')
  const tokenCookie = cookies.find(c => c.startsWith(TOKEN_KEY + '='))
  return tokenCookie ? tokenCookie.split('=')[1] || null : null
}

export function setToken(token: string, maxAgeSeconds = 86400): void {
  if (typeof document === 'undefined') return
  const expires = new Date()
  expires.setTime(expires.getTime() + maxAgeSeconds * 1000)
  document.cookie = `${TOKEN_KEY}=${token}; Path=/; Expires=${expires.toUTCString()}; SameSite=Lax; Secure`
}

export function removeToken(): void {
  if (typeof document === 'undefined') return
  document.cookie = `${TOKEN_KEY}=; Path=/; Max-Age=0; SameSite=Lax`
}

export function setAuthCookie(token: string | null) {
  if (typeof document === 'undefined') return
  if (!token) {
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
