"use client"

import React, { useRef, useState, useEffect, useCallback, useMemo } from 'react'
import { cn } from '@/lib/utils'

export type Column<T> = {
  key: keyof T | string
  label: string
  width?: string | number
  render?: (row: T, index: number) => React.ReactNode
  sortable?: boolean
}

export type VirtualTableProps<T extends object> = {
  data: T[]
  columns: Column<T>[]
  rowHeight?: number
  headerHeight?: number
  onRowClick?: (row: T, index: number) => void
  className?: string
  loading?: boolean
  emptyMessage?: string
  getRowId?: (row: T, index: number) => string
}

const DEFAULT_ROW_HEIGHT = 44
const DEFAULT_HEADER_HEIGHT = 48

export function VirtualTable<T extends object>({
  data,
  columns,
  rowHeight = DEFAULT_ROW_HEIGHT,
  headerHeight = DEFAULT_HEADER_HEIGHT,
  onRowClick,
  className,
  loading = false,
  emptyMessage = 'No data available',
  getRowId,
}: VirtualTableProps<T>) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [scrollTop, setScrollTop] = useState(0)
  const [containerHeight, setContainerHeight] = useState(400)

  useEffect(() => {
    if (containerRef.current) {
      const resizeObserver = new ResizeObserver((entries) => {
        for (const entry of entries) {
          setContainerHeight(entry.contentRect.height)
        }
      })
      resizeObserver.observe(containerRef.current)
      return () => resizeObserver.disconnect()
    }
  }, [])

  const handleScroll = useCallback((e: React.UIEvent<HTMLDivElement>) => {
    setScrollTop(e.currentTarget.scrollTop)
  }, [])

  const totalHeight = data.length * rowHeight
  const startIndex = Math.max(0, Math.floor(scrollTop / rowHeight) - 2)
  const endIndex = Math.min(
    data.length,
    Math.ceil((scrollTop + containerHeight) / rowHeight) + 2
  )
  const visibleItems = data.slice(startIndex, endIndex)
  const offsetY = startIndex * rowHeight

  const getId = useCallback((row: T, idx: number): string => {
    if (getRowId) return getRowId(row, idx)
    return `row-${idx}`
  }, [getRowId])

  if (loading) {
    return (
      <div className={cn('rounded-lg border border-border/30 bg-card/40 overflow-hidden', className)}>
        <div className="flex items-center justify-center py-12 text-muted-foreground">
          Loading...
        </div>
      </div>
    )
  }

  if (data.length === 0) {
    return (
      <div className={cn('rounded-lg border border-border/30 bg-card/40 overflow-hidden', className)}>
        <div className="flex items-center justify-center py-12 text-muted-foreground">
          {emptyMessage}
        </div>
      </div>
    )
  }

  return (
    <div 
      ref={containerRef}
      className={cn('rounded-lg border border-border/30 bg-card/40 overflow-auto', className)}
      style={{ height: containerHeight }}
      onScroll={handleScroll}
      role="table"
      aria-label="Data table"
    >
      {/* Header */}
      <div 
        className="sticky top-0 z-10 flex bg-muted/50 backdrop-blur-sm border-b border-border/20"
        style={{ height: headerHeight, minWidth: '100%' }}
        role="row"
      >
        {columns.map((col, idx) => (
          <div
            key={String(col.key)}
            className="flex items-center px-4 font-semibold text-sm text-muted-foreground"
            style={{ 
              width: col.width || `${100 / columns.length}%`,
              height: headerHeight,
            }}
            role="columnheader"
          >
            {col.label}
          </div>
        ))}
      </div>

      {/* Virtual body */}
      <div style={{ height: totalHeight, position: 'relative', minWidth: '100%' }}>
        <div 
          className="absolute left-0 right-0"
          style={{ transform: `translateY(${offsetY}px)` }}
        >
          {visibleItems.map((row, idx) => {
            const actualIndex = startIndex + idx
            const rowId = getId(row, actualIndex)
            return (
              <div
                key={rowId}
                className={cn(
                  'flex items-center border-b border-border/10 hover:bg-muted/30 transition-colors cursor-pointer',
                  onRowClick && 'clickable'
                )}
                style={{ height: rowHeight }}
                onClick={() => onRowClick?.(row, actualIndex)}
                role="row"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    onRowClick?.(row, actualIndex)
                  }
                }}
                aria-label={`Row ${actualIndex + 1}`}
              >
                {columns.map((col) => (
                  <div
                    key={String(col.key)}
                    className="flex items-center px-4 text-sm"
                    style={{ width: col.width || `${100 / columns.length}%` }}
                    role="cell"
                  >
                    {col.render 
                      ? col.render(row, actualIndex)
                      : (row[col.key as keyof T) ?? '-'}
                  </div>
                ))}
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}

export type SortConfig<T extends object> = {
  key: keyof T
  direction: 'asc' | 'desc'
}

export function useVirtualTableSort<T extends object>(data: T[]) {
  const [sortConfig, setSortConfig] = useState<SortConfig<T> | null>(null)

  const sortedData = useMemo(() => {
    if (!sortConfig) return data
    return [...data].sort((a, b) => {
      const aVal = a[sortConfig.key]
      const bVal = b[sortConfig.key]
      if (aVal === bVal) return 0
      const cmp = aVal < bVal ? -1 : 1
      return sortConfig.direction === 'asc' ? cmp : -cmp
    })
  }, [data, sortConfig])

  const handleSort = useCallback((key: keyof T) => {
    setSortConfig(prev => {
      if (prev?.key !== key) return { key, direction: 'asc' }
      if (prev.direction === 'asc') return { key, direction: 'desc' }
      return null
    })
  }, [])

  return { sortedData, sortConfig, handleSort }
}

export function TableSortIndicator({ direction }: { direction: 'asc' | 'desc' | null | undefined }) {
  if (!direction) return <span className="text-muted-foreground/50">↕</span>
  return <span>{direction === 'asc' ? '↑' : '↓'}</span>
}