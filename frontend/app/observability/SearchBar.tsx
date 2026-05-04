import React from 'react'

type Props = {
  value: string
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void
  placeholder?: string
}

export const SearchBar: React.FC<Props> = ({ value, onChange, placeholder = 'Search datasets...' }) => {
  return (
    <input
      aria-label="search"
      value={value}
      onChange={onChange}
      placeholder={placeholder}
      className="input"
      style={{ width: '100%', maxWidth: 420, marginBottom: 16 }}
    />
  )
}

export default SearchBar
