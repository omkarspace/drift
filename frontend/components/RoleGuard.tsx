import React from 'react'

export const RoleGuard: React.FC<React.PropsWithChildren<{ allowed: string[]; role: string; fallback?: React.ReactNode }>> = ({ allowed, role, fallback = null, children }) => {
  if (allowed.includes(role)) {
    return <>{children}</>
  }
  return <>{fallback}</>
}

export default RoleGuard
