"use client"

import { useEffect, useState, useCallback } from "react"
import { FileText, Plus, GitBranch, ArrowLeft, Eye, Diff, Loader2, CheckCircle2, XCircle, Sparkles } from "lucide-react"
import { api, type PromptSummaryResponse, type PromptResponse, type PromptVersionResponse, type PromptDiffResponse } from "@/lib/api"
import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"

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
      <div className="bg-card border rounded-3xl border-border/40 p-6 flex items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-secondary text-foreground border border-border shadow-inner">
            <FileText className="h-7 w-7" />
          </div>
          <div>
            <h1 className="text-2xl font-black tracking-tight text-foreground">Prompt Registry</h1>
            <p className="text-sm text-muted-foreground">Version-controlled prompt templates with auto-eval</p>
          </div>
        </div>
        <Button onClick={() => { setShowCreate(true); setSelectedId(null) }} className="gap-2">
          <Plus className="w-4 h-4" /> New Prompt
        </Button>
      </div>

      {error && (
        <div className="bg-red-500/10 border border-red-500/30 rounded-2xl p-4 text-red-500 text-sm font-medium flex items-center justify-between">
          <span>{error}</span>
          <button onClick={() => setError(null)} className="text-red-400 hover:text-red-300 font-bold">X</button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        <div className="lg:col-span-1 space-y-4">
          <Card className="border-border/40 p-4 space-y-3">
            <h2 className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Prompts</h2>
            {loading && prompts.length === 0 ? (
              <div className="flex items-center justify-center py-8"><Loader2 className="w-6 h-6 animate-spin text-muted-foreground" /></div>
            ) : prompts.length === 0 ? (
              <p className="text-sm text-muted-foreground py-4 text-center">No prompts yet</p>
            ) : (
              <div className="space-y-1 max-h-[500px] overflow-y-auto">
                {prompts.map((p) => (
                  <button
                    key={p.id}
                    onClick={() => { setSelectedId(p.id); setShowCreate(false) }}
                    className={`w-full text-left px-3 py-2.5 rounded-xl text-sm transition-colors ${
                      selectedId === p.id ? "bg-primary/10 text-primary font-bold" : "hover:bg-muted/50 text-foreground"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="truncate">{p.name}</span>
                      <Badge variant="outline" className="text-[10px] ml-2 shrink-0">v{p.currentVersion}</Badge>
                    </div>
                    {p.description && <p className="text-[11px] text-muted-foreground truncate mt-0.5">{p.description}</p>}
                  </button>
                ))}
              </div>
            )}
          </Card>
        </div>

        <div className="lg:col-span-3 space-y-6">
          {showCreate ? (
            <Card className="border-border/40 p-6 space-y-4">
              <div className="flex items-center gap-2 mb-2">
                <Plus className="w-5 h-5" />
                <h2 className="text-lg font-bold">Create Prompt</h2>
              </div>
              <div>
                <label className="text-xs font-bold uppercase text-muted-foreground mb-1 block">Name</label>
                <Input value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="my-prompt" />
              </div>
              <div>
                <label className="text-xs font-bold uppercase text-muted-foreground mb-1 block">Description</label>
                <Input value={newDesc} onChange={(e) => setNewDesc(e.target.value)} placeholder="Optional description" />
              </div>
              <div>
                <label className="text-xs font-bold uppercase text-muted-foreground mb-1 block">Template</label>
                <Textarea value={newTemplate} onChange={(e) => setNewTemplate(e.target.value)} className="font-mono text-xs min-h-[120px]" placeholder="You are a helpful assistant. Answer: {input}" />
              </div>
              <div className="flex gap-3">
                <Button onClick={handleCreate} disabled={creating || !newName || !newTemplate} className="gap-2">
                  {creating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                  Create
                </Button>
                <Button variant="outline" onClick={() => setShowCreate(false)}>Cancel</Button>
              </div>
            </Card>
          ) : !selected ? (
            <Card className="border-border/40 p-12 text-center">
              <FileText className="w-12 h-12 mx-auto text-muted-foreground/40 mb-4" />
              <p className="text-muted-foreground font-medium">Select a prompt or create a new one</p>
            </Card>
          ) : (
            <>
              <div className="bg-card border rounded-3xl border-border/30 p-6">
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <h2 className="text-xl font-black">{selected.name}</h2>
                    {selected.description && <p className="text-sm text-muted-foreground">{selected.description}</p>}
                    <div className="flex items-center gap-2 mt-2">
                      <Badge variant="secondary" className="text-[10px]">v{selected.currentVersion}</Badge>
                      <Badge variant="outline" className="text-[10px]">{selected.versions.length} versions</Badge>
                      {selected.tags?.map((t) => <Badge key={t} variant="outline" className="text-[10px]">{t}</Badge>)}
                    </div>
                  </div>
                  <Button onClick={() => setShowNewVersion(true)} className="gap-2 shrink-0">
                    <GitBranch className="w-4 h-4" /> New Version
                  </Button>
                </div>
              </div>

              {showNewVersion && (
                <Card className="border-emerald-500/30 p-6 space-y-4">
                  <h3 className="font-bold flex items-center gap-2"><GitBranch className="w-4 h-4" /> Create Version {selected.currentVersion + 1}</h3>
                  <div>
                    <label className="text-xs font-bold uppercase text-muted-foreground mb-1 block">Commit Message</label>
                    <Input value={newVerMessage} onChange={(e) => setNewVerMessage(e.target.value)} placeholder="What changed?" />
                  </div>
                  <div>
                    <label className="text-xs font-bold uppercase text-muted-foreground mb-1 block">New Template</label>
                    <Textarea value={newVerTemplate} onChange={(e) => setNewVerTemplate(e.target.value)} className="font-mono text-xs min-h-[120px]" placeholder="Enter new template..." />
                  </div>
                  <div className="flex gap-3">
                    <Button onClick={handleNewVersion} disabled={creatingVersion || !newVerTemplate} className="gap-2">
                      {creatingVersion ? <Loader2 className="w-4 h-4 animate-spin" /> : <GitBranch className="w-4 h-4" />}
                      Create Version
                    </Button>
                    <Button variant="outline" onClick={() => setShowNewVersion(false)}>Cancel</Button>
                  </div>
                </Card>
              )}

              <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
                <div className="bg-card rounded-2xl p-1.5 border border-border/40 inline-flex">
                  <TabsList className="bg-transparent border-none gap-1">
                    <TabsTrigger value="versions" className="rounded-xl data-[state=active]:bg-card border data-[state=active]:shadow-md gap-2 px-5">
                      <Eye className="w-4 h-4" /> Versions
                    </TabsTrigger>
                    <TabsTrigger value="diff" className="rounded-xl data-[state=active]:bg-card border data-[state=active]:shadow-md gap-2 px-5">
                      <Diff className="w-4 h-4" /> Diff
                    </TabsTrigger>
                  </TabsList>
                </div>

                <TabsContent value="versions" className="space-y-3 animate-fade-in-up">
                  {[...selected.versions].reverse().map((v) => (
                    <Card key={v.version} className="border-border/40 p-5 space-y-3">
                      <div className="flex items-start justify-between">
                        <div className="flex items-center gap-3">
                          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary font-black text-sm">v{v.version}</div>
                          <div>
                            <p className="font-bold text-sm">{v.commitMessage || `Version ${v.version}`}</p>
                            <p className="text-xs text-muted-foreground">{v.createdAt?.slice(0, 19).replace("T", " ")}</p>
                          </div>
                        </div>
                        {v.evalResults && (
                          <Badge className="bg-emerald-500/10 text-emerald-500 border-emerald-500/30 gap-1">
                            <Sparkles className="w-3 h-3" /> Auto-Eval
                          </Badge>
                        )}
                      </div>
                      <pre className="bg-muted/30 rounded-xl p-4 text-xs font-mono whitespace-pre-wrap overflow-x-auto max-h-[120px]">{v.template}</pre>
                      {v.evalResults && (
                        <div className="bg-muted/20 rounded-xl p-3 text-xs space-y-1">
                          <p className="font-bold text-muted-foreground uppercase tracking-widest text-[10px]">Auto-Eval Summary</p>
                          {Object.entries(v.evalResults.summary || {}).map(([k, val]) => (
                            <div key={k} className="flex items-center gap-2">
                              <span className="text-muted-foreground">{k.replace(/_/g, " ")}:</span>
                              <span className="font-bold">{(typeof val === 'number' ? (val * 100).toFixed(0) : val)}%</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </Card>
                  ))}
                </TabsContent>

                <TabsContent value="diff" className="space-y-4 animate-fade-in-up">
                  <Card className="border-border/40 p-5 space-y-4">
                    <div className="flex items-center gap-4">
                      <div>
                        <label className="text-[10px] font-bold uppercase text-muted-foreground block mb-1">From</label>
                        <select value={diffFrom} onChange={(e) => setDiffFrom(Number(e.target.value))}
                          className="h-9 px-3 rounded-lg border bg-muted/50 border-border/40 text-sm font-bold">
                          {selected.versions.map((v) => <option key={v.version} value={v.version}>v{v.version}</option>)}
                        </select>
                      </div>
                      <ArrowLeft className="w-4 h-4 text-muted-foreground mt-5" />
                      <div>
                        <label className="text-[10px] font-bold uppercase text-muted-foreground block mb-1">To</label>
                        <select value={diffTo} onChange={(e) => setDiffTo(Number(e.target.value))}
                          className="h-9 px-3 rounded-lg border bg-muted/50 border-border/40 text-sm font-bold">
                          {selected.versions.map((v) => <option key={v.version} value={v.version}>v{v.version}</option>)}
                        </select>
                      </div>
                      <Button onClick={handleDiff} disabled={diffLoading || diffFrom === diffTo} className="mt-5 gap-2" size="sm">
                        {diffLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Diff className="w-4 h-4" />}
                        Compare
                      </Button>
                    </div>
                  </Card>

                  {diffResult && (
                    <div className="space-y-4">
                      <div className="grid grid-cols-2 gap-4">
                        <Card className="border-border/40 p-4">
                          <p className="text-[10px] font-bold uppercase text-muted-foreground mb-2">From — v{diffResult.fromVersion}</p>
                          <pre className="bg-muted/30 rounded-lg p-3 text-xs font-mono whitespace-pre-wrap max-h-[300px] overflow-y-auto">{diffResult.fromTemplate}</pre>
                        </Card>
                        <Card className="border-border/40 p-4">
                          <p className="text-[10px] font-bold uppercase text-muted-foreground mb-2">To — v{diffResult.toVersion}</p>
                          <pre className="bg-muted/30 rounded-lg p-3 text-xs font-mono whitespace-pre-wrap max-h-[300px] overflow-y-auto">{diffResult.toTemplate}</pre>
                        </Card>
                      </div>

                      {(diffResult.additions.length > 0 || diffResult.removals.length > 0) && (
                        <Card className="border-border/40 p-5 space-y-4">
                          <h3 className="text-sm font-bold">Changes</h3>
                          {diffResult.additions.length > 0 && (
                            <div className="space-y-1">
                              <p className="text-[10px] font-bold uppercase text-emerald-500">Added ({diffResult.additions.length})</p>
                              {diffResult.additions.map((line, i) => (
                                <div key={i} className="bg-emerald-500/5 border border-emerald-500/20 rounded-lg px-3 py-1.5 text-xs font-mono">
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
                        </Card>
                      )}

                      {diffResult.additions.length === 0 && diffResult.removals.length === 0 && (
                        <Card className="border-border/40 p-6 text-center text-muted-foreground text-sm">
                          No changes between these versions
                        </Card>
                      )}
                    </div>
                  )}
                </TabsContent>
              </Tabs>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
