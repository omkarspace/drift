"use client"

import { useEffect, useState, useRef } from "react"
import { MessageSquare } from "lucide-react"

type Msg = { role: "user" | "ai"; text: string; id: string };

/**
 * Data-aware response generator for the AI Assistant.
 * In a production system, this could be a real LLM call with RAG.
 */
function generateSmartResponse(userInput: string, intelligence: any): string {
  const t = userInput.toLowerCase().trim()
  if (!intelligence) return "I'm still loading system context. Please hold on a moment."
  
  if (t.includes("health") || t.includes("status") || t.includes("summarize")) {
    return intelligence.summary
  }
  if (t.includes("recommend") || t.includes("suggest") || t.includes("action")) {
    return `Based on current reflection levels, I've identified the following recommendations: ${intelligence.recommendations.join(" ")}`
  }
  if (t.includes("reflection") || t.includes("mirror") || t.includes("deviation")) {
    return `Current mirror deviation score is ${intelligence.key_metrics.reflection}. We consider anything above 0.2 a warning and above 0.4 as critical.`
  }
  if (t.includes("llm")) {
    return `LLM quality metrics are holding steady. We're monitoring correlations between tabular mirror differentials and model toxicity/flagging.`
  }
  
  return "I'm not sure about that specific query. Try asking about 'system health', 'recommendations', or 'reflection status'."
}

export function AIAssistant() {
  const [messages, setMessages] = useState<Msg[]>([
    { id: "ai-1", role: "ai", text: "Connecting to Model Observatory intelligence..." },
  ])
  const [input, setInput] = useState<string>("")
  const [loading, setLoading] = useState(false)
  const [intelligence, setIntelligence] = useState<any>(null)
  const [recentPrompts, setRecentPrompts] = useState<string[]>([])
  
  const promptTemplates = [
    "Summarize system health",
    "What are your recommendations?",
    "Check for deviation alerts",
    "How is the LLM performing?",
  ]

  useEffect(() => {
    async function fetchIntelligence() {
      try {
        const res = await fetch('http://localhost:8000/analytics/intelligence')
        if (!res.ok) throw new Error("API down")
        const data = await res.json()
        setIntelligence(data)
        setMessages(m => [
          ...m,
          { id: "ai-init", role: "ai", text: `Protocol established. ${data.summary}` }
        ])
      } catch (err) {
        console.error("AI Assistant intelligence fetch failed", err)
        setMessages(m => {
          if (m.some(msg => msg.id === "ai-err")) return m;
          return [
            ...m,
            { id: "ai-err", role: "ai", text: "I'm having trouble reaching the analytics engine. Some data may be unavailable." }
          ]
        })
      }
    }
    fetchIntelligence()
  }, [])

  useEffect(() => {
    try {
      const raw = localStorage.getItem("darpan_recent_prompts")
      if (raw) setRecentPrompts(JSON.parse(raw))
    } catch {}
  }, [])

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
    
    // Simulate thinking
    setTimeout(() => {
      const reply = generateSmartResponse(text, intelligence)
      const aiMsg: Msg = { id: `a-${Date.now()}`, role: "ai", text: reply }
      setMessages((m) => [...m, aiMsg])
      setLoading(false)
      
      const next = [text, ...recentPrompts.filter((p) => p !== text)].slice(0, 5)
      setRecentPrompts(next)
      localStorage.setItem("darpan_recent_prompts", JSON.stringify(next))
    }, 600)
  }

  const onKeyDown: React.KeyboardEventHandler<HTMLInputElement> = (e) => {
    if (e.key === 'Enter' && canSend) {
      e.preventDefault()
      send()
    }
  }

  return (
    <section aria-label="AI Assistant" className="rounded-xl border bg-card p-4 shadow-sm flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2"><MessageSquare className="h-5 w-5 text-primary" /><strong>AI Assistant</strong></div>
        <span className="text-xs text-muted-foreground">Live</span>
      </div>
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
        <label htmlFor="ai-chat-input" className="sr-only">Consult Darpan Observer</label>
        <input
          id="ai-chat-input"
          className="flex-1 border rounded-md px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary"
          placeholder={loading ? "Reflecting..." : "Consult Darpan Observer..."}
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
