"use client"

import React from 'react'
import { X } from 'lucide-react'
import { cn } from '@/lib/utils'

type DrawerProps = {
  isOpen: boolean
  onClose: () => void
  title?: string
  children: React.ReactNode
  side?: 'left' | 'right'
  size?: 'sm' | 'md' | 'lg' | 'xl' | 'full'
}

const sizeClasses = {
  sm: '320px',
  md: '400px',
  lg: '500px',
  xl: '640px',
  full: '100%',
}

export function Drawer({ isOpen, onClose, title, children, side = 'right', size = 'md' }: DrawerProps) {
  if (!isOpen) return null

  return (
    <div 
      className="fixed inset-0 z-50 flex"
      role="dialog"
      aria-modal="true"
      aria-labelledby={title ? 'drawer-title' : undefined}
    >
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200"
        onClick={onClose}
        aria-hidden="true"
      />
      
      {/* Drawer panel */}
      <div 
        className={cn(
          "relative bg-background border-border/20 shadow-2xl flex flex-col animate-in",
          side === 'right' ? 'slide-in-from-right' : 'slide-in-from-left',
          side === 'right' ? 'ml-auto' : 'mr-auto'
        )}
        style={{ 
          width: sizeClasses[size], 
          maxWidth: '100%',
          height: '100%',
          maxHeight: '100vh',
        }}
      >
        {/* Header */}
        {title && (
          <div className="flex items-center justify-between px-6 py-4 border-b border-border/20 shrink-0">
            <h2 id="drawer-title" className="font-semibold text-lg">{title}</h2>
            <button
              onClick={onClose}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors"
              aria-label="Close drawer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}
        
        {/* Body */}
        <div className="flex-1 overflow-auto p-6">
          {children}
        </div>

        {/* Footer (optional) */}
        <div className="shrink-0 px-6 py-4 border-t border-border/20 bg-muted/10">
          <button onClick={onClose} className="btn btn-secondary w-full">
            Close
          </button>
        </div>
      </div>
    </div>
  )
}

type DrawerSectionProps = {
  title: string
  children: React.ReactNode
}

export function DrawerSection({ title, children }: DrawerSectionProps) {
  return (
    <div className="mb-6">
      <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3">
        {title}
      </h3>
      {children}
    </div>
  )
}

type DrawerItemProps = {
  label: string
  value?: string | number
  children?: React.ReactNode
}

export function DrawerItem({ label, value, children }: DrawerItemProps) {
  return (
    <div className="flex items-center justify-between py-2">
      <span className="text-sm text-muted-foreground">{label}</span>
      {children || <span className="text-sm font-medium">{value ?? '-'}</span>}
    </div>
  )
}

type DrawerListProps = {
  items: { label: string; value: string }[]
}

export function DrawerList({ items }: DrawerListProps) {
  return (
    <div className="space-y-1">
      {items.map((item, idx) => (
        <DrawerItem key={idx} label={item.label} value={item.value} />
      ))}
    </div>
  )
}