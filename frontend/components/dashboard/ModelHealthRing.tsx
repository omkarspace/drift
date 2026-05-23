"use client"

import { useEffect, useState } from "react"
import { cn } from "@/lib/utils"

interface ModelHealthRingProps {
  score: number
  modelName: string
  size?: number
  showLabel?: boolean
  className?: string
}

export function ModelHealthRing({
  score,
  modelName,
  size = 120,
  showLabel = true,
  className,
}: ModelHealthRingProps) {
  const [animatedScore, setAnimatedScore] = useState(0)
  const radius = (size - 16) / 2
  const circumference = 2 * Math.PI * radius
  const strokeDashoffset = circumference - (animatedScore / 100) * circumference

  useEffect(() => {
    const duration = 1000
    const steps = 60
    const increment = score / steps
    let current = 0
    
    const timer = setInterval(() => {
      current += increment
      if (current >= score) {
        setAnimatedScore(score)
        clearInterval(timer)
      } else {
        setAnimatedScore(Math.floor(current))
      }
    }, duration / steps)

    return () => clearInterval(timer)
  }, [score])

  const getColor = (value: number) => {
    if (value >= 80) return "text-foreground"
    if (value >= 60) return "text-yellow-500"
    if (value >= 40) return "text-muted-foreground"
    return "text-red-500"
  }

  const colorClass = getColor(animatedScore)

  return (
    <div className={cn("flex flex-col items-center", className)}>
      <div className="relative" style={{ width: size, height: size }}>
        <svg
          className="w-full h-full transform -rotate-90"
          viewBox={`0 0 ${size} ${size}`}
        >
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke="currentColor"
            strokeWidth="8"
            fill="none"
            className="text-muted/20"
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke="currentColor"
            strokeWidth="8"
            fill="none"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
            className={cn("transition-all duration-1000 ease-out", colorClass)}
            style={{
              filter: `drop-shadow(0 0 6px currentColor)`,
            }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center pt-1">
          <span className={cn("text-3xl font-black tracking-tighter", colorClass)}>
            {animatedScore}
          </span>
          <span className="text-[10px] font-bold text-muted-foreground/30 uppercase tracking-widest -mt-1">
            Status
          </span>
        </div>
      </div>
      {showLabel && (
        <p className="mt-2 text-sm font-medium text-center text-muted-foreground">
          {modelName}
        </p>
      )}
    </div>
  )
}