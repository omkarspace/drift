"use client"

import { useEffect, useState, useRef } from "react"
import { MessageSquare } from "lucide-react"
import { apiClient } from "@/lib/api-client"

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
  if (t.includes("reflection") || t.includes("mirror") || t.includes("distortion")) {
    return `Current mirror distortion score is ${intelligence.key_metrics.reflection}. We consider any distortion above 0.2 a warning and above 0.4 as critical.`
  }
  if (t.includes("llm") || t.includes("fidelity")) {
    return `LLM fidelity metrics are holding steady. We're monitoring reflections between tabular distortion differentials and model toxicity.`
  }
  
  return "I'm not sure about that specific query. Try asking about 'system health', 'recommendations', or 'reflection status'."
}

export function AIAssistant() {
  const [messages, setMessages] = useState<Msg[]>([
    { id: "ai-1", role: "ai", text: "Synchronizing with Reflexive Mirror..." },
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
        const data = await apiClient.get<{ summary?: string; status?: string }>('/api/v1/health/system')
        setIntelligence(data)
        setMessages(m => [
          ...m,
          { id: "ai-init", role: "ai", text: `Connected. ${data.summary ?? `System status: ${data.status ?? "healthy"}.`}` }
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
    <section aria-label="AI Assistant" className="rounded-xl border bg-card/50 backdrop-blur-sm p-4 shadow-sm flex flex-col gap-2 bg-card border">
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-primary/10 text-primary">
            <MessageSquare className="h-4 w-4" />
          </div>
          <strong className="text-sm font-bold tracking-tight">Observer Intelligence</strong>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="relative flex h-1.5 w-1.5">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75"></span>
            <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-primary"></span>
          </span>
          <span className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground/60">Live Reflection</span>
        </div>
      </div>
      <div className="flex flex-wrap gap-2 mb-2" aria-label="Prompt templates">
        {promptTemplates.map((t) => (
          <button key={t} type="button" onClick={() => setInput(t)} className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider rounded-full bg-primary/5 text-primary border border-primary/10 hover:bg-primary/10 transition-colors">
            {t}
          </button>
        ))}
      </div>
      {recentPrompts.length > 0 && (
        <div className="flex flex-wrap gap-2 mb-2" aria-label="Recent prompts">
          {recentPrompts.map((p, idx) => (
            <button key={`${p}-${idx}`} type="button" onClick={() => setInput(p)} className="px-2.5 py-1 text-[10px] font-medium rounded-full bg-muted/20 hover:bg-muted/40 transition-colors">
              {p}
            </button>
          ))}
        </div>
      )}
      <div className="flex-1 max-h-60 overflow-auto px-2 py-3 border-t border-border/10 space-y-3" role="log" aria-live="polite">
        {messages.map((m) => (
          <div key={m.id} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`p-3 rounded-2xl max-w-[85%] text-sm ${
              m.role === 'user' 
                ? 'bg-primary text-primary-foreground shadow-lg shadow-primary/10 rounded-tr-none' 
                : 'bg-muted/30 text-foreground border border-border/10 rounded-tl-none'
            }`}>
              {m.text}
            </div>
          </div>
        ))}
        <div ref={endRef} />
      </div>
      <div className="flex gap-2 pt-3">
        <label htmlFor="ai-chat-input" className="sr-only">Consult Darpan Observer</label>
        <input
          id="ai-chat-input"
          className="flex-1 border-border/10 rounded-xl px-4 py-2.5 text-sm bg-background/40 backdrop-blur-md focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all"
          placeholder={loading ? "Reflecting..." : "Consult Darpan Observer..."}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={onKeyDown}
        />
        <button 
          onClick={send} 
          className="px-4 py-2.5 rounded-xl bg-gradient-to-br from-primary to-primary text-primary-foreground font-bold text-xs uppercase tracking-widest shadow-lg shadow-primary/20 hover:opacity-90 disabled:opacity-50 transition-all" 
          disabled={!canSend} 
          aria-label="Send"
        >
          Send
        </button>
      </div>
    </section>
  )
}
