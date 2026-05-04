import React from 'react'

type CardProps = {
  title?: string
  children?: React.ReactNode
  footer?: React.ReactNode
  style?: React.CSSProperties
  onClick?: React.MouseEventHandler<HTMLDivElement>
}

export const Card: React.FC<CardProps> = ({ title, children, footer, style, onClick }) => {
  return (
    <section className="card" style={{ padding: 16, borderRadius: 8, border: '1px solid var(--card-border)', background: 'var(--surface)', cursor: onClick ? 'pointer' : undefined, ...style }} onClick={onClick}>
      {title && <div style={{ fontWeight: 600, marginBottom: 8 }}>{title}</div>}
      <div>{children}</div>
      {footer && <div style={{ marginTop: 8 }}>{footer}</div>}
    </section>
  )
}

export default Card
