"use client";
import React, { useState } from "react";

export function AIAssistant(): JSX.Element {
  const [messages, setMessages] = useState<{ id: string; role: string; text: string }[]>([
    { id: "ai-1", role: "ai", text: "Hi! I’m Drift AI assistant. Ask me about drift or insights." }
  ])
  const [input, setInput] = useState("")

  const send = () => {
    const t = input.trim();
    if (!t) return;
    setMessages(m => [...m, { id: String(Date.now()), role: "user", text: t }])
    setInput("")
    const reply = t.toLowerCase().includes("drift")
      ? "Drift detection identifies distribution changes and alerts."
      : "Thanks for your prompt. I can help with drift, data quality, and model performance."
    setTimeout(() => {
      setMessages(m => [...m, { id: String(Date.now()) + "-r", role: "ai", text: reply }])
    }, 350)
  }

  const canSend = input.trim().length > 0

  return (
    <section aria-label="AI Assistant" className="rounded-xl border bg-card p-4 shadow-sm">
      <div className="flex items-center justify-between">
        <strong>AI Assistant</strong>
        <span className="text-xs text-muted-foreground">Live</span>
      </div>
      <div className="mt-2 mb-2" aria-label="Messages">
        {messages.map((m) => (
          <div key={m.id} className={m.role === user ? text-right : text-left}>
            <span className={m.role === user ? bg-primary/10
