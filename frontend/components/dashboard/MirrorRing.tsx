"use client";

import { motion } from "framer-motion";

interface MirrorRingProps {
  score: number;
  size?: "sm" | "md" | "lg";
}

const sizeMap = {
  sm: { outer: 48, stroke: 4 },
  md: { outer: 64, stroke: 5 },
  lg: { outer: 96, stroke: 6 },
};

export function MirrorRing({ score, size = "md" }: MirrorRingProps) {
  const { outer, stroke } = sizeMap[size];
  const radius = (outer - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (score / 100) * circumference;

  const color =
    score >= 80
      ? "#34d399"
      : score >= 50
      ? "#fbbf24"
      : "#f43f5e";

  return (
    <svg width={outer} height={outer} className="transform -rotate-90">
      <circle
        cx={outer / 2}
        cy={outer / 2}
        r={radius}
        stroke="rgba(255,255,255,0.1)"
        strokeWidth={stroke}
        fill="none"
      />
      <motion.circle
        cx={outer / 2}
        cy={outer / 2}
        r={radius}
        stroke={color}
        strokeWidth={stroke}
        fill="none"
        strokeLinecap="round"
        strokeDasharray={circumference}
        initial={{ strokeDashoffset: circumference }}
        animate={{ strokeDashoffset: offset }}
        transition={{ duration: 1, ease: "easeOut" }}
      />
    </svg>
  );
}
