"use client"

import { useCallback, useEffect, useRef } from 'react'

export const FOCUSABLE_SELECTORS = [
  'button:not([disabled])',
  'a[href]',
  'input:not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
  '[contenteditable]',
].join(', ')

export function getFocusableElements(container: Element | Document): HTMLElement[] {
  return Array.from(container.querySelectorAll(FOCUSABLE_SELECTORS))
}

export function getFirstFocusable(container: Element | Document): HTMLElement | null {
  const elements = getFocusableElements(container)
  return elements[0] || null
}

export function getLastFocusable(container: Element | Document): HTMLElement | null {
  const elements = getFocusableElements(container)
  return elements[elements.length - 1] || null
}

export function getNextFocusable(container: Element | Document, current: HTMLElement): HTMLElement | null {
  const elements = getFocusableElements(container)
  const idx = elements.indexOf(current)
  return elements[idx + 1] || null
}

export function getPrevFocusable(container: Element | Document, current: HTMLElement): HTMLElement | null {
  const elements = getFocusableElements(container)
  const idx = elements.indexOf(current)
  return elements[idx - 1] || null
}

export function trapFocus(container: Element): () => void {
  const previousActive = document.activeElement as HTMLElement
  
  const handleKeyDown = (e: KeyboardEvent) => {
    if (e.key !== 'Tab') return
    
    const first = getFirstFocusable(container)
    const last = getLastFocusable(container)
    
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault()
      last?.focus()
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault()
      first?.focus()
    }
  }
  
  document.addEventListener('keydown', handleKeyDown)
  first?.focus()
  
  return () => {
    document.removeEventListener('keydown', handleKeyDown)
    previousActive?.focus()
  }
}

export function useFocusTrap(containerRef: React.RefObject<Element>) {
  useEffect(() => {
    if (!containerRef.current) return
    return trapFocus(containerRef.current)
  }, [containerRef])
}

export function focusFirst(container: Element) {
  const first = getFirstFocusable(container)
  first?.focus()
  return first
}

export function useSkipLink(targetId: string) {
  const handleClick = useCallback((e: React.MouseEvent) => {
    e.preventDefault()
    const target = document.getElementById(targetId)
    target?.focus()
    target?.scrollIntoView({ behavior: 'smooth' })
  }, [targetId])
  
  return { handleClick }
}

export function announceToScreenReader(message: string, priority: 'polite' | 'assertive' = 'polite') {
  const announcement = document.createElement('div')
  announcement.setAttribute('role', 'status')
  announcement.setAttribute('aria-live', priority)
  announcement.setAttribute('aria-atomic', 'true')
  announcement.className = 'sr-only'
  announcement.textContent = message
  
  document.body.appendChild(announcement)
  setTimeout(() => announcement.remove(), 1000)
}

export function SROnly({ children }: { children: React.ReactNode }) {
  return (
    <span className="sr-only" style={{
      position: 'absolute',
      width: '1px',
      height: '1px',
      padding: 0,
      margin: '-1px',
      overflow: 'hidden',
      clip: 'rect(0, 0, 0, 0)',
      whiteSpace: 'nowrap',
      border: 0,
    }}>
      {children}
    </span>
  )
}

export function useAnnounce() {
  return announceToScreenReader
}

export function useKeyboardShortcuts(shortcuts: Record<string, () => void>) {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const key = [
        e.ctrlKey && 'Ctrl',
        e.shiftKey && 'Shift',
        e.altKey && 'Alt',
        e.key.toUpperCase(),
      ].filter(Boolean).join('+')
      
      const handler = shortcuts[key]
      if (handler) {
        e.preventDefault()
        handler()
      }
    }
    
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [shortcuts])
}

export function useReducedMotion() {
  const mediaQuery = typeof window !== 'undefined' 
    ? window.matchMedia('(prefers-reduced-motion: reduce)')
    : null
  
  return mediaQuery?.matches ?? false
}

export function clickOnEnter(e: React.KeyboardEvent, handler: () => void) {
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault()
    handler()
  }
}

export const keyboardNavigationProps = {
  role: 'button',
  tabIndex: 0,
  onKeyDown: (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      ;(e.target as HTMLElement).click()
    }
  },
}