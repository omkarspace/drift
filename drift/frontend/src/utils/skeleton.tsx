import * as React from "react";

// Reusable skeleton placeholder for loading content
export function Skeleton({ height = 16, width = "100%", style }: { height?: number; width?: string; style?: React.CSSProperties; }) {
  return (
    <div
      aria-label="Loading"
      role="status"
      style={{
        height,
        width,
        borderRadius: 6,
        background: "linear-gradient(90deg, rgba(255,255,255,0.06), rgba(255,255,255,0.2), rgba(255,255,255,0.06))",
        backgroundSize: "200% 100%",
        animation: "skeleton-loading 1.2s linear infinite",
        ...style,
      }}
    />
  );
}

