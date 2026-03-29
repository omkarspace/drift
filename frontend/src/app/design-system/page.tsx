"use client";
import React, { useEffect, useState } from 'react';
import tokens from '../../design/tokens.json';

// Simple viewer for design tokens to give a quick, visible win
export default function DesignSystemPage() {
  const [copied, setCopied] = useState(false);
  const copy = () => {
    navigator.clipboard.writeText(JSON.stringify(tokens, null, 2));
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };
  return (
    <div className="p-6 space-y-4">
      <h1 className="text-2xl font-bold">Drift Design System</h1>
      <p className="text-sm text-muted-foreground">A quick view into the token map driving the UI.</p>
      <button onClick={copy} className="px-4 py-2 rounded bg-primary text-primary-foreground">Copy Tokens</button>
      {copied && <span className="ml-2 text-sm text-green-400">Copied!</span>}
      <pre className="p-4 border rounded bg-card max-w-4xl overflow-auto">{JSON.stringify(tokens, null, 2)}</pre>
    </div>
  );
}
