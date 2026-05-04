import { toast } from 'sonner'

type ToastOptions = {
  description?: string
  duration?: number
  closeButton?: boolean
}

export function showError(message: string, options?: ToastOptions): void {
  toast.error(message, {
    description: options?.description,
    duration: options?.duration ?? 5000,
    closeButton: options?.closeButton ?? true,
  })
}

export function showSuccess(message: string, options?: ToastOptions): void {
  toast.success(message, {
    description: options?.description,
    duration: options?.duration ?? 3000,
    closeButton: options?.closeButton ?? false,
  })
}

export function showWarning(message: string, options?: ToastOptions): void {
  toast.warning(message, {
    description: options?.description,
    duration: options?.duration ?? 4000,
    closeButton: options?.closeButton ?? true,
  })
}

export function showInfo(message: string, options?: ToastOptions): void {
  toast.info(message, {
    description: options?.description,
    duration: options?.duration ?? 3000,
    closeButton: options?.closeButton ?? false,
  })
}

export function showApiError(error: unknown, fallbackMessage = 'An error occurred'): void {
  let message = fallbackMessage
  let description = ''

  if (error instanceof Error) {
    message = error.message
  } else if (typeof error === 'object' && error !== null) {
    const err = error as { response?: { data?: { detail?: string } }; message?: string }
    if (err.response?.data?.detail) {
      message = err.response.data.detail
    } else if (err.message) {
      message = err.message
    }
  } else if (typeof error === 'string') {
    message = error
  }

  if (message.length > 100) {
    description = message
    message = fallbackMessage
  }

  showError(message, { description })
}

export function showNetworkError(error: unknown): void {
  if (error instanceof TypeError && error.message.includes('fetch')) {
    showError('Network error', { 
      description: 'Please check your internet connection' 
    })
    return
  }
  showApiError(error, 'Failed to connect to server')
}

export function showAuthError(error: unknown): void {
  if (error instanceof Error && error.message.includes('401')) {
    showError('Session expired', { 
      description: 'Please log in again' 
    })
    return
  }
  if (error instanceof Error && error.message.includes('403')) {
    showError('Access denied', { 
      description: 'You do not have permission for this action' 
    })
    return
  }
  showApiError(error, 'Authentication failed')
}

export function showFormError(errors: Record<string, string>): void {
  const messages = Object.entries(errors)
    .map(([field, message]) => `${field}: ${message}`)
    .join('\n')
  
  showError('Validation failed', { description: messages })
}