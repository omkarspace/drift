"use client"

import { useEffect, useState, useCallback } from "react"
import { FileText, Plus, GitBranch, ArrowLeft, Eye, Diff, Loader2, Sparkles } from "lucide-react"
import { api, type PromptSummaryResponse, type PromptResponse, type PromptDiffResponse } from "@/lib/api"

export default function PromptsPage() {
  const [prompts, setPrompts] = useState<PromptSummaryResponse[]>([])
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [selected, setSelected] = useState<PromptResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showCreate, setShowCreate] = useState(false)
  const [newName, setNewName] = useState("")
  const [newDesc, setNewDesc] = useState("")
  const [newTemplate, setNewTemplate] = useState("")
  const [creating, setCreating] = useState(false)
  const [showNewVersion, setShowNewVersion] = useState(false)
  const [newVerTemplate, setNewVerTemplate] = useState("")
  const [newVerMessage, setNewVerMessage] = useState("")
  const [creatingVersion, setCreatingVersion] = useState(false)
  const [diffResult, setDiffResult] = useState<PromptDiffResponse | null>(null)
  const [diffFrom, setDiffFrom] = useState(1)
  const [diffTo, setDiffTo] = useState(1)
  const [diffLoading, setDiffLoading] = useState(false)
  const [activeTab, setActiveTab] = useState("versions")

  const fetchPrompts = useCallback(async () => {
    try {
      setLoading(true)
      const data = await api.listPrompts()
      setPrompts(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load prompts")
    } finally {
      setLoading(false)
    }
  }, [])

  const fetchSelected = useCallback(async (id: string) => {
    try {
      const data = await api.getPrompt(id)
      setSelected(data)
      setDiffFrom(1)
      setDiffTo(data.currentVersion)
      setDiffResult(null)
      setShowNewVersion(false)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load prompt")
    }
  }, [])

  useEffect(() => { fetchPrompts() }, [fetchPrompts])

  useEffect(() => {
    if (selectedId) fetchSelected(selectedId)
    else setSelected(null)
  }, [selectedId, fetchSelected])

  const handleCreate = async () => {
    if (!newName || !newTemplate) return
    setCreating(true)
    try {
      const prompt = await api.createPrompt({ name: newName, template: newTemplate, description: newDesc || undefined })
      setPrompts((prev) => [...prev, {
        id: prompt.id, name: prompt.name, description: prompt.description,
        tags: prompt.tags, currentVersion: prompt.currentVersion,
        versionCount: prompt.versions.length, createdAt: prompt.createdAt, updatedAt: prompt.updatedAt,
      }])
      setShowCreate(false)
      setNewName("")
      setNewDesc("")
      setNewTemplate("")
      setSelectedId(prompt.id)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Create failed")
    } finally {
      setCreating(false)
    }
  }

  const handleNewVersion = async () => {
    if (!selectedId || !newVerTemplate) return
    setCreatingVersion(true)
    try {
      const version = await api.createPromptVersion(selectedId, newVerTemplate, newVerMessage || undefined, true)
      setNewVerTemplate("")
      setNewVerMessage("")
      setShowNewVersion(false)
      await fetchSelected(selectedId)
      await fetchPrompts()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Version creation failed")
    } finally {
      setCreatingVersion(false)
    }
  }

  const handleDiff = async () => {
    if (!selectedId || diffFrom === diffTo) return
    setDiffLoading(true)
    try {
      const result = await api.diffPromptVersions(selectedId, diffFrom, diffTo)
      setDiffResult(result)
      setActiveTab("diff")
    } catch (err) {
      setError(err instanceof Error ? err.message : "Diff failed")
    } finally {
      setDiffLoading(false)
    }
  }

  return (
    <div className="w-full max-w-[1600px] mx-auto py-4 sm:py-6 space-y-6">
      <div className="glass rounded-2xl p-6 flex items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/5 border border-white/10 shadow-inner">
            <FileText className="h-7 w-7 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-black tracking-tight text-white">Prompt Registry</h1>
            <p className="text-sm text-zinc-500">Version-controlled prompt templates with auto-eval</p>
          </div>
        </div>
        <button onClick={() => { setShowCreate(true); setSelectedId(null) }} className="px-4 py-2 bg-emerald-400 text-zinc-950 rounded-xl font-medium hover:bg-emerald-300 transition-colors disabled:opacity-50 flex items-center gap-2">
          <Plus className="w-4 h-4" /> New Prompt
        </button>
      </div>

      {error && (
        <div className="bg-red-500/10 border border-red-500/30 rounded-2xl p-4 text-red-500 text-sm font-medium flex items-center justify-between">
          <span>{error}</span>
          <button onClick={() => setError(null)} className="text-red-400 hover:text-red-300 font-bold">X</button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="space-y-4">
          <div className="glass rounded-xl p-4 space-y-3">
            <h2 className="text-xs font-bold uppercase tracking-widest text-zinc-500">Prompts</h2>
            {loading && prompts.length === 0 ? (
              <div className="flex items-center justify-center py-8"><Loader2 className="w-6 h-6 animate-spin text-zinc-500" /></div>
            ) : prompts.length === 0 ? (
              <p className="text-sm text-zinc-500 py-4 text-center">No prompts yet</p>
            ) : (
              <div className="space-y-2 max-h-[500px] overflow-y-auto">
                {prompts.map((p) => (
                  <div
                    key={p.id}
                    onClick={() => { setSelectedId(p.id); setShowCreate(false) }}
                    className={`glass rounded-xl p-3 border-l-4 cursor-pointer transition-all ${
                      selectedId === p.id
                        ? "border-l-emerald-400 border-emerald-400/50 bg-emerald-400/10"
                        : "border-l-zinc-600"
                    } glass-hover`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="truncate text-sm font-medium text-white">{p.name}</span>
                      <span className="px-2 py-0.5 rounded-full text-xs font-medium border bg-zinc-500/20 text-zinc-400 border-zinc-500/30 shrink-0 ml-2">v{p.currentVersion}</span>
                    </div>
                    {p.description && <p className="text-[11px] text-zinc-500 truncate mt-0.5">{p.description}</p>}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="lg:col-span-2 space-y-6">
          {showCreate ? (
            <div className="glass rounded-xl p-6 space-y-4">
              <div className="flex items-center gap-2 mb-2">
                <Plus className="w-5 h-5 text-white" />
                <h2 className="text-lg font-bold text-white">Create Prompt</h2>
              </div>
              <div>
                <label className="text-xs font-bold uppercase text-zinc-500 mb-1 block">Name</label>
                <input value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="my-prompt"
                  className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-2.5 text-white placeholder-zinc-600 outline-none focus:border-emerald-400/50" />
              </div>
              <div>
                <label className="text-xs font-bold uppercase text-zinc-500 mb-1 block">Description</label>
                <input value={newDesc} onChange={(e) => setNewDesc(e.target.value)} placeholder="Optional description"
                  className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-2.5 text-white placeholder-zinc-600 outline-none focus:border-emerald-400/50" />
              </div>
              <div>
                <label className="text-xs font-bold uppercase text-zinc-500 mb-1 block">Template</label>
                <textarea value={newTemplate} onChange={(e) => setNewTemplate(e.target.value)}
                  className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-2.5 text-white placeholder-zinc-600 outline-none focus:border-emerald-400/50 font-mono text-sm min-h-[120px]"
                  placeholder="You are a helpful assistant. Answer: {input}" />
              </div>
              <div className="flex gap-3">
                <button onClick={handleCreate} disabled={creating || !newName || !newTemplate} className="px-4 py-2 bg-emerald-400 text-zinc-950 rounded-xl font-medium hover:bg-emerald-300 transition-colors disabled:opacity-50 flex items-center gap-2">
                  {creating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                  Create
                </button>
                <button onClick={() => setShowCreate(false)} className="px-4 py-2 glass rounded-xl text-sm text-zinc-400 hover:text-white transition-colors">Cancel</button>
              </div>
            </div>
          ) : !selected ? (
            <div className="glass rounded-xl p-12 text-center">
              <FileText className="w-12 h-12 mx-auto text-zinc-500/40 mb-4" />
              <p className="text-zinc-500 font-medium">Select a prompt or create a new one</p>
            </div>
          ) : (
            <>
              <div className="glass rounded-2xl p-6">
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <h2 className="text-xl font-black text-white">{selected.name}</h2>
                    {selected.description && <p className="text-sm text-zinc-500">{selected.description}</p>}
                    <div className="flex items-center gap-2 mt-2">
                      <span className="px-2 py-0.5 rounded-full text-xs font-medium border bg-zinc-500/20 text-zinc-400 border-zinc-500/30">v{selected.currentVersion}</span>
                      <span className="px-2 py-0.5 rounded-full text-xs font-medium border bg-zinc-500/20 text-zinc-400 border-zinc-500/30">{selected.versions.length} versions</span>
                      {selected.tags?.map((t) => <span key={t} className="px-2 py-0.5 rounded-full text-xs font-medium border bg-zinc-500/20 text-zinc-400 border-zinc-500/30">{t}</span>)}
                    </div>
                  </div>
                  <button onClick={() => setShowNewVersion(true)} className="px-4 py-2 bg-emerald-400 text-zinc-950 rounded-xl font-medium hover:bg-emerald-300 transition-colors disabled:opacity-50 flex items-center gap-2 shrink-0">
                    <GitBranch className="w-4 h-4" /> New Version
                  </button>
                </div>
              </div>

              {showNewVersion && (
                <div className="glass rounded-xl p-6 space-y-4 border-emerald-500/30">
                  <h3 className="font-bold text-white flex items-center gap-2"><GitBranch className="w-4 h-4" /> Create Version {selected.currentVersion + 1}</h3>
                  <div>
                    <label className="text-xs font-bold uppercase text-zinc-500 mb-1 block">Commit Message</label>
                    <input value={newVerMessage} onChange={(e) => setNewVerMessage(e.target.value)} placeholder="What changed?"
                      className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-2.5 text-white placeholder-zinc-600 outline-none focus:border-emerald-400/50" />
                  </div>
                  <div>
                    <label className="text-xs font-bold uppercase text-zinc-500 mb-1 block">New Template</label>
                    <textarea value={newVerTemplate} onChange={(e) => setNewVerTemplate(e.target.value)}
                      className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-2.5 text-white placeholder-zinc-600 outline-none focus:border-emerald-400/50 font-mono text-sm min-h-[120px]"
                      placeholder="Enter new template..." />
                  </div>
                  <div className="flex gap-3">
                    <button onClick={handleNewVersion} disabled={creatingVersion || !newVerTemplate} className="px-4 py-2 bg-emerald-400 text-zinc-950 rounded-xl font-medium hover:bg-emerald-300 transition-colors disabled:opacity-50 flex items-center gap-2">
                      {creatingVersion ? <Loader2 className="w-4 h-4 animate-spin" /> : <GitBranch className="w-4 h-4" />}
                      Create Version
                    </button>
                    <button onClick={() => setShowNewVersion(false)} className="px-4 py-2 glass rounded-xl text-sm text-zinc-400 hover:text-white transition-colors">Cancel</button>
                  </div>
                </div>
              )}

              <div className="flex gap-1 glass rounded-xl p-1 inline-flex">
                {["versions", "diff"].map((tab) => {
                  const Icon = tab === "versions" ? Eye : Diff
                  return (
                    <button key={tab} onClick={() => setActiveTab(tab)}
                      className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                        activeTab === tab ? "bg-emerald-400/20 text-emerald-400" : "text-zinc-500 hover:text-white"
                      }`}>
                      <Icon className="h-4 w-4" />
                      {tab === "versions" ? "Versions" : "Diff"}
                    </button>
                  )
                })}
              </div>

              {activeTab === "versions" && (
                <div className="space-y-3 animate-fade-in-up">
                  {[...selected.versions].reverse().map((v) => (
                    <div key={v.version} className="glass rounded-xl p-5 space-y-3">
                      <div className="flex items-start justify-between">
                        <div className="flex items-center gap-3">
                          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-400/10 text-emerald-400 font-black text-sm">v{v.version}</div>
                          <div>
                            <p className="font-bold text-sm text-white">{v.commitMessage || `Version ${v.version}`}</p>
                            <p className="text-xs text-zinc-500">{v.createdAt?.slice(0, 19).replace("T", " ")}</p>
                          </div>
                        </div>
                        {v.evalResults && (
                          <span className="px-2 py-0.5 rounded-full text-xs font-medium border bg-emerald-500/20 text-emerald-500 border-emerald-500/30 flex items-center gap-1 shrink-0">
                            <Sparkles className="w-3 h-3" /> Auto-Eval
                          </span>
                        )}
                      </div>
                      <pre className="glass rounded-xl p-4 text-xs font-mono whitespace-pre-wrap overflow-x-auto max-h-[120px] text-zinc-300">{v.template}</pre>
                      {v.evalResults && (
                        <div className="glass rounded-xl p-3 text-xs space-y-1">
                          <p className="font-bold text-zinc-500 uppercase tracking-widest text-[10px]">Auto-Eval Summary</p>
                          {Object.entries(v.evalResults.summary || {}).map(([k, val]) => (
                            <div key={k} className="flex items-center gap-2">
                              <span className="text-zinc-500">{k.replace(/_/g, " ")}:</span>
                              <span className="font-bold text-white">{(typeof val === 'number' ? (val * 100).toFixed(0) : val)}%</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {activeTab === "diff" && (
                <div className="space-y-4 animate-fade-in-up">
                  <div className="glass rounded-xl p-5 space-y-4">
                    <div className="flex items-center gap-4">
                      <div>
                        <label className="text-[10px] font-bold uppercase text-zinc-500 block mb-1">From</label>
                        <select value={diffFrom} onChange={(e) => setDiffFrom(Number(e.target.value))}
                          className="h-9 px-3 rounded-lg border bg-white/5 border-white/10 text-sm font-bold text-white outline-none focus:border-emerald-400/50">
                          {selected.versions.map((v) => <option key={v.version} value={v.version}>v{v.version}</option>)}
                        </select>
                      </div>
                      <ArrowLeft className="w-4 h-4 text-zinc-500 mt-5" />
                      <div>
                        <label className="text-[10px] font-bold uppercase text-zinc-500 block mb-1">To</label>
                        <select value={diffTo} onChange={(e) => setDiffTo(Number(e.target.value))}
                          className="h-9 px-3 rounded-lg border bg-white/5 border-white/10 text-sm font-bold text-white outline-none focus:border-emerald-400/50">
                          {selected.versions.map((v) => <option key={v.version} value={v.version}>v{v.version}</option>)}
                        </select>
                      </div>
                      <button onClick={handleDiff} disabled={diffLoading || diffFrom === diffTo} className="mt-5 px-4 py-2 bg-emerald-400 text-zinc-950 rounded-xl font-medium hover:bg-emerald-300 transition-colors disabled:opacity-50 flex items-center gap-2 text-sm">
                        {diffLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Diff className="w-4 h-4" />}
                        Compare
                      </button>
                    </div>
                  </div>

                  {diffResult && (
                    <div className="space-y-4">
                      <div className="grid grid-cols-2 gap-4">
                        <div className="glass rounded-xl p-4">
                          <p className="text-[10px] font-bold uppercase text-zinc-500 mb-2">From — v{diffResult.fromVersion}</p>
                          <pre className="glass rounded-lg p-3 text-xs font-mono whitespace-pre-wrap max-h-[300px] overflow-y-auto text-zinc-300">{diffResult.fromTemplate}</pre>
                        </div>
                        <div className="glass rounded-xl p-4">
                          <p className="text-[10px] font-bold uppercase text-zinc-500 mb-2">To — v{diffResult.toVersion}</p>
                          <pre className="glass rounded-lg p-3 text-xs font-mono whitespace-pre-wrap max-h-[300px] overflow-y-auto text-zinc-300">{diffResult.toTemplate}</pre>
                        </div>
                      </div>

                      {(diffResult.additions.length > 0 || diffResult.removals.length > 0) && (
                        <div className="glass rounded-xl p-5 space-y-4">
                          <h3 className="text-sm font-bold text-white">Changes</h3>
                          {diffResult.additions.length > 0 && (
                            <div className="space-y-1">
                              <p className="text-[10px] font-bold uppercase text-emerald-500">Added ({diffResult.additions.length})</p>
                              {diffResult.additions.map((line, i) => (
                                <div key={i} className="bg-emerald-500/5 border border-emerald-500/20 rounded-lg px-3 py-1.5 text-xs font-mono text-emerald-400">
                                  + {line}
                                </div>
                              ))}
                            </div>
                          )}
                          {diffResult.removals.length > 0 && (
                            <div className="space-y-1">
                              <p className="text-[10px] font-bold uppercase text-red-500">Removed ({diffResult.removals.length})</p>
                              {diffResult.removals.map((line, i) => (
                                <div key={i} className="bg-red-500/5 border border-red-500/20 rounded-lg px-3 py-1.5 text-xs font-mono line-through text-red-400">
                                  - {line}
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      )}

                      {diffResult.additions.length === 0 && diffResult.removals.length === 0 && (
                        <div className="glass rounded-xl p-6 text-center text-zinc-500 text-sm">
                          No changes between these versions
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  )
}
