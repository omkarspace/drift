import React from 'react'

type Column = { key: string; label: string };
type DataTableProps = {
  data: Array<Record<string, any>>
  columns: Column[]
  onRowClick?: (row: Record<string, any>) => void
}

export const DataTable: React.FC<DataTableProps> = ({ data, columns, onRowClick }) => {
  return (
    <table style={{ width: '100%', borderCollapse: 'collapse' }} aria-label="data-table">
      <thead>
        <tr>
          {columns.map((c) => (
            <th key={c.key} style={{ textAlign: 'left', padding: '8px', borderBottom: '1px solid #e5e7eb' }}>{c.label}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {data.map((row, idx) => (
          <tr key={idx} onClick={() => onRowClick?.(row)} style={{ cursor: onRowClick ? 'pointer' : 'default' }}>
            {columns.map((c) => (
              <td key={c.key} style={{ padding: '8px', borderBottom: '1px solid #f0f0f0' }}>
                {String(row[c.key] ?? '')}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  )
}

export default DataTable
