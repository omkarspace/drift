"use client"

import { useEffect, useState, useRef } from "react"
import { Activity, Brain, Clock, Database, Gauge, TrendingUp, Loader2, Bell, Settings, RefreshCw, Server, AlertTriangle, History } from "lucide-react"
type Msg = { role: "user" | "ai"; text: string; id: string };

function generateAiResponse(userInput: string, history: Msg[]): string {
  const t = userInput.toLowerCase().trim();
  if (!t) return "How can I assist you today?";
  if (t.includes("hello") || t.includes("hi")) {
    return "Hello! I’m Drift AI assistant. I can help explain drift detection, AI insights, and recommended actions.";
  }
  if (t.includes("drift")) {
    return "Drift detection identifies distribution changes in data and model behavior. You can set thresholds and alerts.";
  }
  if (t.includes("dashboard") || t.includes("insight") ) {
    return "From the dashboard you can view AI insights, prompts, and suggested actions.";
  }
  const lastUser = history.filter((m) => m.role === "user").slice(-1)[0]?.text ?? "data";
  return `In short: ${userInput}. Context: ${lastUser}. Want a step-by-step example?`;
}

export function AIAssistant(): JSX.Element {
  const [messages, setMessages] = useState<Msg[]>([
    { id: "ai-1", role: "ai", text: "Hi! I’m Drift AI assistant. Ask me about drift or insights." },
  ])
  const [input, setInput] = useState<string>("")
  const [loading, setLoading] = useState(false)
  const [recentPrompts, setRecentPrompts] = useState<string[]>([])
  const promptTemplates = [
    "Summarize the latest metrics and insights",
    "Identify top features driving drift",
    "Suggest actions to reduce drift and improve accuracy",
    "Compare model performance over last 24h vs 7d",
  ]

  // Load recent prompts from localStorage
  useEffect(() => {
    try {
      const raw = localStorage.getItem("drift_recent_prompts")
      if (raw) setRecentPrompts(JSON.parse(raw))
    } catch {}
  }, [])

  // Persist recent prompts
  const saveRecent = (arr: string[]) => {
    localStorage.setItem("drift_recent_prompts", JSON.stringify(arr))
  }
  const endRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [messages.length])

  const canSend = input.trim().length > 0 && !loading

  const send = () => {
    const text = input.trim()
    if (!text) return
    const userMsg: Msg = { id: `u-${Date.now()}`, role: "user", text }
    setMessages((m) => [...m, userMsg])
    setInput("")
    setLoading(true)
    setTimeout(() => {
      const reply = generateAiResponse(text, messages)
      const aiMsg: Msg = { id: `a-${Date.now()}`, role: "ai", text: reply }
      setMessages((m) => [...m, aiMsg])
      setLoading(false)
      // Update recent prompts
      if (text) {
        const next = [text, ...recentPrompts.filter((p) => p !== text)].slice(0, 5)
        setRecentPrompts(next)
        saveRecent(next)
      }
    }, 350)
  }

  const onKeyDown: React.KeyboardEventHandler<HTMLInputElement> = (e) => {
    if (e.key === 'Enter' && canSend) {
      e.preventDefault()
      send()
    }
  }

  // Local skeleton for loading state (inline, no extra files)
  const Skeleton: React.FC<{ height?: number; width?: string }>=({ height = 40, width = "100%" }) => (
    <div aria-label="Loading" role="status" style={{ height, width, borderRadius: 6, background: "linear-gradient(90deg, rgba(255,255,255,0.06), rgba(255,255,255,0.2), rgba(255,255,255,0.06))", backgroundSize: "200% 100%", animation: "skeleton-loading 1.2s linear infinite" }} />
  )

  if (messages.length === 1 && loading) {
    // quick fallback skeleton when initial load happens
    return (
      <section aria-label="AI Assistant" className="rounded-xl border bg-card p-4 shadow-sm flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2"><span>💬</span><strong>AI Assistant</strong></div>
          <span className="text-xs text-muted-foreground">Live</span>
        </div>
        <div className="flex-1"><Skeleton height={60} width="60%" /></div>
        <div className="flex gap-2 pt-2"><Skeleton height={40} width="40%" /></div>
      </section>
    )
  }

  return (
    <section aria-label="AI Assistant" className="rounded-xl border bg-card p-4 shadow-sm flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2"><span>💬</span><strong>AI Assistant</strong></div>
        <span className="text-xs text-muted-foreground">Live</span>
      </div>
      {/* Templates and recent prompts */}
      <div className="flex flex-wrap gap-2 mb-2" aria-label="Prompt templates">
        {promptTemplates.map((t) => (
          <button key={t} type="button" onClick={() => setInput(t)} className="px-2 py-1 text-xs rounded bg-primary/10 text-primary border border-primary/30 hover:bg-primary/20">
            {t}
          </button>
        ))}
      </div>
      {recentPrompts.length > 0 && (
        <div className="flex flex-wrap gap-2 mb-2" aria-label="Recent prompts">
          {recentPrompts.map((p, idx) => (
            <button key={`${p}-${idx}`} type="button" onClick={() => setInput(p)} className="px-2 py-1 text-xs rounded bg-muted/20 hover:bg-muted/40">
              {p}
            </button>
          ))}
        </div>
      )}
      <div className="flex-1 max-h-60 overflow-auto px-2 py-1 border-t" role="log" aria-live="polite">
        {messages.map((m) => (
          <div key={m.id} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`m-1 p-2 rounded-xl max-w-xs ${m.role === 'user' ? 'bg-primary/10 text-primary' : 'bg-card text-foreground'}`}>
              {m.text}
            </div>
          </div>
        ))}
        <div ref={endRef} />
      </div>
      <div className="flex gap-2 pt-2">
        <input
          className="flex-1 border rounded-md px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary"
          placeholder={loading ? "Thinking..." : "Ask Drift AI..."}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={onKeyDown}
        />
        <button onClick={send} className="px-3 py-2 rounded-md bg-primary text-primary-foreground" disabled={!canSend} aria-label="Send">
          Send
        </button>
      </div>
    </section>
  )
}