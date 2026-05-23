"use client";

import { useMemo } from "react";

interface MirrorRingProps {
  score: number; // 0-100, where 100 is perfect
  size?: 'sm' | 'md' | 'lg';
  showLabel?: boolean;
  label?: string;
}

export function MirrorRing({ 
  score, 
  size = 'md', 
  showLabel = true,
  label = 'Mirror Fidelity'
}: MirrorRingProps) {
  const dimensions = {
    sm: { size: 80, stroke: 6, font: 'text-lg' },
    md: { size: 120, stroke: 8, font: 'text-2xl' },
    lg: { size: 180, stroke: 10, font: 'text-4xl' }
  };
  
  const { size: ringSize, stroke, font } = dimensions[size];
  const radius = (ringSize - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (score / 100) * circumference;
  
  // Calculate distortion based on drift (inverse of score)
  const driftPercent = 100 - score;
  const distortion = useMemo(() => {
    if (driftPercent < 5) return { turbulence: 0, scale: 0, opacity: 0 };
    if (driftPercent < 15) return { turbulence: 0.01, scale: 2, opacity: 0.3 };
    if (driftPercent < 30) return { turbulence: 0.02, scale: 4, opacity: 0.6 };
    return { turbulence: 0.035, scale: 8, opacity: 0.9 };
  }, [driftPercent]);
  
  // Determine health state
  const getHealthState = () => {
    if (score >= 80) return { color: '#10b981', label: 'Aligned', glow: 'shadow-emerald-500/30' };
    if (score >= 60) return { color: '#f59e0b', label: 'Shifting', glow: 'shadow-amber-500/30' };
    if (score >= 40) return { color: '#f97316', label: 'Distorted', glow: 'shadow-orange-500/30' };
    return { color: '#ef4444', label: 'Shattered', glow: 'shadow-red-500/40' };
  };
  
  const health = getHealthState();
  
  // Calculate fracture lines for shattered state
  const fractures = useMemo(() => {
    if (driftPercent < 15) return [];
    
    const numFractures = Math.floor(driftPercent / 10);
    const lines: { x1: number; y1: number; x2: number; y2: number; opacity: number }[] = [];
    
    for (let i = 0; i < numFractures; i++) {
      const angle = (i / numFractures) * Math.PI * 2 + Math.random() * 0.5;
      const startOffset = 0.3 + Math.random() * 0.3;
      const endOffset = 0.8 + Math.random() * 0.2;
      
      lines.push({
        x1: Math.cos(angle) * radius * startOffset,
        y1: Math.sin(angle) * radius * startOffset,
        x2: Math.cos(angle) * radius * endOffset,
        y2: Math.sin(angle) * radius * endOffset,
        opacity: 0.3 + Math.random() * 0.4
      });
    }
    
    return lines;
  }, [driftPercent, radius]);
  
  // SVG center
  const center = ringSize / 2;
  
  return (
    <div className="relative inline-flex items-center justify-center">
      <svg
        width={ringSize}
        height={ringSize}
        className={`transform -rotate-90 ${driftPercent > 15 ? 'animate-pulse-slow' : ''}`}
        style={{
          filter: driftPercent > 5 ? `url(#distortion-${Math.floor(driftPercent / 10)})` : undefined
        }}
      >
        {/* SVG Filters for distortion */}
        <defs>
          {/* Fractal noise for turbulence */}
          <filter id="turbulence-low" x="-20%" y="-20%" width="140%" height="140%">
            <feTurbulence type="fractalNoise" baseFrequency="0.01" numOctaves="2" result="noise" />
            <feDisplacementMap in="SourceGraphic" in2="noise" scale="2" xChannelSelector="R" yChannelSelector="G" />
          </filter>
          <filter id="turbulence-medium" x="-20%" y="-20%" width="140%" height="140%">
            <feTurbulence type="fractalNoise" baseFrequency="0.02" numOctaves="3" result="noise" />
            <feDisplacementMap in="SourceGraphic" in2="noise" scale="4" xChannelSelector="R" yChannelSelector="G" />
          </filter>
          <filter id="turbulence-high" x="-20%" y="-20%" width="140%" height="140%">
            <feTurbulence type="fractalNoise" baseFrequency="0.03" numOctaves="4" result="noise" />
            <feDisplacementMap in="SourceGraphic" in2="noise" scale="8" xChannelSelector="R" yChannelSelector="G" />
          </filter>
          
          {/* Glow effect */}
          <filter id={`glow-${health.label.toLowerCase()}`} x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="4" result="coloredBlur" />
            <feMerge>
              <feMergeNode in="coloredBlur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
        
        {/* Background ring */}
        <circle
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={stroke}
          className="text-muted/20"
        />
        
        {/* Progress ring */}
        <circle
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          stroke={health.color}
          strokeWidth={stroke}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          className={`transition-all duration-1000 ${health.glow}`}
          style={{
            filter: `drop-shadow(0 0 6px ${health.color}40)`
          }}
        />
        
        {/* Fracture lines for high drift */}
        {driftPercent >= 15 && fractures.map((fracture, i) => (
          <line
            key={i}
            x1={center + fracture.x1}
            y1={center + fracture.y1}
            x2={center + fracture.x2}
            y2={center + fracture.y2}
            stroke={health.color}
            strokeWidth="1.5"
            strokeLinecap="round"
            opacity={fracture.opacity}
            className="animate-pulse"
          />
        ))}
        
        {/* Center text */}
        <text
          x={center}
          y={center}
          textAnchor="middle"
          dominantBaseline="middle"
          className={`${font} font-bold fill-foreground`}
        >
          {score}
        </text>
      </svg>
      
      {/* Health status badge */}
      {showLabel && (
        <div 
          className={`
            absolute -bottom-6 left-1/2 -translate-x-1/2 
            px-2 py-0.5 rounded text-[10px] font-semibold uppercase tracking-wider
            transition-colors duration-300
            ${score >= 80 ? 'bg-secondary text-foreground' : ''}
            ${score >= 60 && score < 80 ? 'bg-secondary text-muted-foreground' : ''}
            ${score >= 40 && score < 60 ? 'bg-orange-500/20 text-muted-foreground' : ''}
            ${score < 40 ? 'bg-red-500/20 text-red-400' : ''}
          `}
        >
          {health.label}
        </div>
      )}
    </div>
  );
}

// Compact version for use in cards
export function MiniMirrorRing({ score, size = 'sm' }: { score: number; size?: 'sm' | 'md' }) {
  const dimensions = {
    sm: { size: 40, stroke: 4 },
    md: { size: 60, stroke: 5 }
  };
  
  const { size: ringSize, stroke } = dimensions[size];
  const radius = (ringSize - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (score / 100) * circumference;
  
  const getColor = () => {
    if (score >= 80) return '#10b981';
    if (score >= 60) return '#f59e0b';
    if (score >= 40) return '#f97316';
    return '#ef4444';
  };
  
  const center = ringSize / 2;
  
  return (
    <svg
      width={ringSize}
      height={ringSize}
      className="transform -rotate-90"
    >
      <circle
        cx={center}
        cy={center}
        r={radius}
        fill="none"
        stroke="currentColor"
        strokeWidth={stroke}
        className="text-muted/20"
      />
      <circle
        cx={center}
        cy={center}
        r={radius}
        fill="none"
        stroke={getColor()}
        strokeWidth={stroke}
        strokeDasharray={circumference}
        strokeDashoffset={offset}
        strokeLinecap="round"
        style={{
          filter: `drop-shadow(0 0 3px ${getColor()}60)`
        }}
      />
      <text
        x={center}
        y={center}
        textAnchor="middle"
        dominantBaseline="middle"
        className="text-xs font-bold fill-foreground"
      >
        {score}
      </text>
    </svg>
  );
}