import React from 'react'

type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'ghost'
  fullWidth?: boolean
}

export const Button: React.FC<ButtonProps> = ({ variant = 'primary', fullWidth = false, children, ...rest }) => {
  const style: React.CSSProperties = {
    padding: '10px 14px',
    borderRadius: 6,
    border: '1px solid',
    cursor: 'pointer',
    background: '#fff',
    color: '#111',
    borderColor: '#d1d5db',
  }
  if (variant === 'primary') {
    style.background = '#2563eb'
    style.color = '#fff'
    style.borderColor = '#2563eb'
  } else if (variant === 'secondary') {
    style.background = '#f3f4f6'
    style.color = '#111'
    style.borderColor = '#d1d5db'
  } else if (variant === 'ghost') {
    style.background = 'transparent'
    style.borderColor = 'transparent'
  }
  if (fullWidth) {
    style.width = '100%'
  }
  return <button style={style} {...rest}>{children ?? 'Button'}</button>
}

export default Button
