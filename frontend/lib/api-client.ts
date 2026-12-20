/**
 * Unified, typed HTTP client for Darpan API v1.
 *
 * - Reads base URL from validated lib/env.ts
 * - Attaches JWT Bearer token from useAuthStore and X-Workspace-ID from useUIStore
 * - Automatically retries once on 401 after refreshing the JWT
 * - Throws structured ApiClientError instead of silently returning null
 */

import { env } from '@/lib/env'
import { useAuthStore } from '@/stores/auth-store'
import { useUIStore } from '@/stores/ui-store'

export class ApiClientError extends Error {
  readonly status: number
  readonly code: string
  readonly requestId?: string
  readonly details?: Record<string, unknown>

  constructor(params: {
    message: string
    status: number
    code?: string
    requestId?: string
    details?: Record<string, unknown>
  }) {
    super(params.message)
    this.name = 'ApiClientError'
    this.status = params.status
    this.code = params.code ?? `HTTP_${params.status}`
    this.requestId = params.requestId
    this.details = params.details
  }
}

interface RequestOptions extends Omit<RequestInit, 'body'> {
  body?: unknown
  skipAuth?: boolean
  _retried?: boolean
}

function buildUrl(path: string): string {
  const base = env.NEXT_PUBLIC_API_URL.replace(/\/$/, '')
  const cleanPath = path.startsWith('/') ? path : `/${path}`
  return `${base}${cleanPath}`
}

async function parseError(response: Response): Promise<ApiClientError> {
  try {
    const payload = await response.json()
    if (payload?.error) {
      return new ApiClientError({
        message: payload.error.message || response.statusText || 'Request failed',
        status: response.status,
        code: payload.error.code,
        requestId: payload.error.request_id,
        details: payload.error.details,
      })
    }
    return new ApiClientError({
      message:
        typeof payload?.detail === 'string'
          ? payload.detail
          : response.statusText || 'Request failed',
      status: response.status,
    })
  } catch {
    return new ApiClientError({
      message: response.statusText || 'Network or server error',
      status: response.status,
    })
  }
}

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { body, skipAuth = false, _retried = false, headers: customHeaders, ...rest } = options

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(customHeaders as Record<string, string>),
  }

  if (!skipAuth && typeof window !== 'undefined') {
    const token = useAuthStore.getState().accessToken
    if (token) {
      headers['Authorization'] = `Bearer ${token}`
    }
    const workspaceId = useUIStore.getState().activeWorkspaceId
    if (workspaceId) {
      headers['X-Workspace-ID'] = workspaceId
    }
  }

  const response = await fetch(buildUrl(path), {
    ...rest,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  })

  if (response.status === 401 && !skipAuth && !_retried && typeof window !== 'undefined') {
    const nextToken = await useAuthStore.getState().refreshSession()
    if (nextToken) {
      return request<T>(path, { ...options, _retried: true })
    }
  }

  if (!response.ok) {
    throw await parseError(response)
  }

  if (response.status === 204) {
    return undefined as T
  }

  return response.json() as Promise<T>
}

export const apiClient = {
  get: <T>(path: string, options?: RequestOptions) =>
    request<T>(path, { ...options, method: 'GET' }),
  post: <T>(path: string, body?: unknown, options?: RequestOptions) =>
    request<T>(path, { ...options, method: 'POST', body }),
  put: <T>(path: string, body?: unknown, options?: RequestOptions) =>
    request<T>(path, { ...options, method: 'PUT', body }),
  patch: <T>(path: string, body?: unknown, options?: RequestOptions) =>
    request<T>(path, { ...options, method: 'PATCH', body }),
  delete: <T>(path: string, options?: RequestOptions) =>
    request<T>(path, { ...options, method: 'DELETE' }),
}
