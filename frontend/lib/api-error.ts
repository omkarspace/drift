import { showApiError, showNetworkError, showAuthError } from './toasts'

export interface ApiError {
  response?: {
    data?: {
      detail?: string | string[]
    }
    status?: number
  }
  message?: string
}

export interface ApiResponse<T> {
  data?: T
  error?: string
  status: number
}

export async function handleApiRequest<T>(
  request: Promise<any>,
  options?: {
    onSuccess?: (data: T) => void
    onError?: (error: unknown) => void
    skipToast?: boolean
  }
): Promise<T | null> {
  try {
    const response = await request
    
    if (!response.ok) {
      const error = await response.json().catch(() => ({}))
      if (!options?.skipToast) {
        showApiError(error)
      }
      options?.onError?.(error)
      return null
    }
    
    const data = await response.json()
    options?.onSuccess?.(data)
    return data
  } catch (error) {
    if (!options?.skipToast) {
      if (error instanceof TypeError) {
        showNetworkError(error)
      } else {
        showApiError(error)
      }
    }
    options?.onError?.(error)
    return null
  }
}

export function createApiHandler(baseUrl: string, defaultHeaders: HeadersInit = {}) {
  return {
    async get<T>(path: string, options?: RequestInit): Promise<T | null> {
      return handleApiRequest<T>(
        fetch(`${baseUrl}${path}`, { ...options, headers: { ...defaultHeaders, ...options?.headers } }),
        { skipToast: (options?.headers as Record<string, string>)?.['Skip-Toast'] === 'true' }
      )
    },

    async post<T>(path: string, body?: any, options?: RequestInit): Promise<T | null> {
      return handleApiRequest<T>(
        fetch(`${baseUrl}${path}`, {
          ...options,
          method: 'POST',
          headers: { 'Content-Type': 'application/json', ...defaultHeaders, ...options?.headers },
          body: body ? JSON.stringify(body) : undefined,
        }),
        { skipToast: (options?.headers as Record<string, string>)?.['Skip-Toast'] === 'true' }
      )
    },

    async put<T>(path: string, body?: any, options?: RequestInit): Promise<T | null> {
      return handleApiRequest<T>(
        fetch(`${baseUrl}${path}`, {
          ...options,
          method: 'PUT',
          headers: { 'Content-Type': 'application/json', ...defaultHeaders, ...options?.headers },
          body: body ? JSON.stringify(body) : undefined,
        })
      )
    },

    async delete<T>(path: string, options?: RequestInit): Promise<T | null> {
      return handleApiRequest<T>(
        fetch(`${baseUrl}${path}`, { ...options, method: 'DELETE', headers: { ...defaultHeaders, ...options?.headers } })
      )
    },
  }
}

export function getErrorMessage(error: unknown): string {
  if (error instanceof Error) return error.message
  if (typeof error === 'object' && error !== null) {
    const e = error as { response?: { data?: { detail?: string } }; message?: string }
    if (e.response?.data?.detail) {
      const detail = e.response.data.detail
      return Array.isArray(detail) ? detail[0] : detail
    }
    if (e.message) return e.message
  }
  return 'An unknown error occurred'
}

export { showApiError, showNetworkError, showAuthError }