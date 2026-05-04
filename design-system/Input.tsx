import React from 'react'

type InputProps = React.InputHTMLAttributes<HTMLInputElement> & {
  variant?: 'default' | 'small' | 'dark'
}

export default function Input({ variant = 'default', ...props }: InputProps) {
  const className = variant === 'small' ? 'input small' : 'input'
  return <input className={className} {...props} />
}
