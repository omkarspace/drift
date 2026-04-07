"use client";
import React, { useEffect, useState } from 'react';

const tokens = {
  colors: {
    primary: 'hsl(var(--primary))',
    secondary: 'hsl(var(--secondary))',
    accent: 'hsl(var(--accent))',
    background: 'hsl(var(--background))',
    foreground: 'hsl(var(--foreground))',
    muted: 'hsl(var(--muted))',
    border: 'hsl(var(--border))',
  },
  spacing: {
    sm: '0.5rem',
    md: '1rem',
    lg: '1.5rem',
    xl: '2rem',
  },
  borderRadius: {
    sm: '0.125rem',
    md: '0.375rem',
    lg: '0.75rem',
  },
};

export default function DesignSystemPage() {
  const [copied, setCopied] = useState(false);

  const copy = () => {
    navigator.clipboard.writeText(JSON.stringify(tokens, null, 2));
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="p-6 space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Drift Design System</h1>
          <p className="text-muted-foreground mt-1">A quick view into the token map driving the UI.</p>
        </div>
        <button 
          onClick={copy} 
          className="px-4 py-2 rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 transition-colors"
        >
          {copied ? 'Copied!' : 'Copy Tokens'}
        </button>
      </div>

      <section>
        <h2 className="text-xl font-semibold mb-4">Color Palette</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {Object.entries(tokens.colors).map(([name, value]) => (
            <div key={name} className="p-4 rounded-lg border bg-card">
              <div 
                className="w-full h-16 rounded-md mb-3" 
                style={{ backgroundColor: value }}
              />
              <p className="text-sm font-medium">{name}</p>
              <p className="text-xs text-muted-foreground font-mono">{value}</p>
            </div>
          ))}
        </div>
      </section>

      <section>
        <h2 className="text-xl font-semibold mb-4">Spacing</h2>
        <div className="flex gap-4">
          {Object.entries(tokens.spacing).map(([name, value]) => (
            <div key={name} className="text-center">
              <div 
                className="bg-primary mx-auto mb-2 rounded"
                style={{ width: value, height: value }}
              />
              <p className="text-sm font-medium">{name}</p>
              <p className="text-xs text-muted-foreground">{value}</p>
            </div>
          ))}
        </div>
      </section>

      <section>
        <h2 className="text-xl font-semibold mb-4">Border Radius</h2>
        <div className="flex gap-4 items-end">
          {Object.entries(tokens.borderRadius).map(([name, value]) => (
            <div key={name} className="text-center">
              <div 
                className="bg-primary mx-auto mb-2"
                style={{ 
                  width: '4rem', 
                  height: '4rem', 
                  borderRadius: value 
                }}
              />
              <p className="text-sm font-medium">{name}</p>
              <p className="text-xs text-muted-foreground">{value}</p>
            </div>
          ))}
        </div>
      </section>

      <section>
        <h2 className="text-xl font-semibold mb-4">JSON Output</h2>
        <pre className="p-4 border rounded-lg bg-card overflow-auto max-w-2xl">
          {JSON.stringify(tokens, null, 2)}
        </pre>
      </section>
    </div>
  );
}