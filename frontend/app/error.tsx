'use client'

import React, { useEffect } from 'react'
import { ErrorState } from '@/components/shared/ErrorState'

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    console.error('[AppError]', error)
  }, [error])

  return (
    <div className="flex min-h-screen items-center justify-center p-6">
      <ErrorState
        title="Something went wrong"
        message={error.message || 'An unexpected error occurred.'}
        onRetry={reset}
      />
    </div>
  )
}
