import React from 'react'

type Entry = {
  lineage_id?: string|number
  source_dataset: string
  target_dataset: string
  operation: string
  timestamp?: string
}

const operationColors: Record<string, string> = {
  'transform': '#8b5cf6',
  'filter': '#f59e0b', 
  'aggregate': '#10b981',
  'join': '#3b82f6',
  'train': '#ec4899',
  'infer': '#6366f1',
  'validate': '#14b8a6',
  'export': '#f97316',
  'default': '#64748b',
}

function getOperationColor(op: string): string {
  return operationColors[op.toLowerCase()] || operationColors['default']
}

const LineageGraph: React.FC<{ entries: Entry[] }> = ({ entries }) => {
  const nodes = React.useMemo(() => {
    const set = new Set<string>()
    entries.forEach((e) => {
      set.add(e.source_dataset)
      set.add(e.target_dataset)
    })
    return Array.from(set)
  }, [entries])

  const centerX = 420
  const centerY = 130
  const radius = 110
  const positions: Record<string, { x: number; y: number }> = {}
  const angleStep = nodes.length > 0 ? (2 * Math.PI) / nodes.length : 0
  nodes.forEach((name, idx) => {
    const a = idx * angleStep - Math.PI / 2
    positions[name] = {
      x: centerX + Math.cos(a) * radius,
      y: centerY + Math.sin(a) * radius,
    }
  })

  return (
    <svg width="900" height="300" role="img" aria-label="data lineage graph" style={{ marginTop: 12 }}>
      <defs>
        <marker id="arrow" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto" markerUnits="strokeWidth">
          <path d="M0,0 L0,8 L12,4 z" fill="#64748b" />
        </marker>
        {Object.entries(operationColors).map(([op, color]) => (
          <marker key={op} id={`arrow-${op}`} markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto" markerUnits="strokeWidth">
            <path d="M0,0 L0,8 L12,4 z" fill={color} />
          </marker>
        ))}
      </defs>

      {/* Edges with operation labels */}
      {entries.map((e, i) => {
        const s = positions[e.source_dataset]
        const t = positions[e.target_dataset]
        if (!s || !t) return null
        
        const opColor = getOperationColor(e.operation)
        const midX = (s.x + t.x) / 2
        const midY = (s.y + t.y) / 2
        const dx = t.x - s.x
        const dy = t.y - s.y
        const len = Math.sqrt(dx * dx + dy * dy)
        const nx = -dy / len * 15
        const ny = dx / len * 15

        return (
          <g key={i}>
            <line 
              x1={s.x} y1={s.y} 
              x2={t.x - (dx/len)*20} y2={t.y - (dy/len)*20} 
              stroke={opColor} 
              strokeWidth={2.5} 
              strokeDasharray={e.operation === 'filter' ? '5,3' : 'none'}
              markerEnd={`url(#arrow-${e.operation})`}
            />
            {/* Edge label background */}
            <rect 
              x={midX - 32} 
              y={midY - 10} 
              width={64} 
              height={20} 
              rx={4}
              fill="white"
              stroke={opColor}
              strokeWidth={1}
              opacity={0.9}
            />
            {/* Edge label */}
            <text 
              x={midX} 
              y={midY + 4} 
              textAnchor="middle" 
              fontSize={10} 
              fontWeight={600}
              fill={opColor}
              style={{ textTransform: 'capitalize' }}
            >
              {e.operation}
            </text>
          </g>
        )
      })}

      {/* Nodes */}
      {nodes.map((n, idx) => {
        const p = positions[n]
        return (
          <g key={idx}>
            <circle 
              cx={p!.x} 
              cy={p!.y} 
              r={22} 
              fill="#f8fafc" 
              stroke="#1e293b" 
              strokeWidth={2}
            />
            <circle cx={p!.x} cy={p!.y} r={18} fill="#e2e8f0" />
            <text 
              x={p!.x} 
              y={p!.y + 32} 
              textAnchor="middle" 
              fontSize={11} 
              fontWeight={600}
              fill="#1e293b"
              style={{ userSelect: 'none' }}
            >
              {n.length > 16 ? n.slice(0, 14) + '...' : n}
            </text>
          </g>
        )
      })}
    </svg>
  )
}

export default LineageGraph