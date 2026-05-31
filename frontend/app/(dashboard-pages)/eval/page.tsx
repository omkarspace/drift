"use client"

import { useEffect, useState, useCallback } from "react"
import { FlaskConical, CheckCircle2, XCircle, Play, Database, Plus, Loader2, FileText, BarChart3 } from "lucide-react"
import { api, type EvalRunResponse, type EvalMetricsResponse, type DatasetResponse } from "@/lib/api"
import { cn } from "@/lib/utils"

const DEFAULT_CASES = JSON.stringify([
  { input: "What is Python?", output: "Python is a programming language.", expectedContext: ["Python is a programming language created by Guido van Rossum."] },
  { input: "Explain RAG", output: "RAG stands for Retrieval Augmented Generation.", expectedContext: ["RAG is an AI technique for retrieval augmented generation."] },
], null, 2)

export default function EvalPage() {
  const [activeTab, setActiveTab] = useState("run")
  const [selectedEvaluators, setSelectedEvaluators] = useState<string[]>(["faithfulness", "relevance"])
  const [casesJson, setCasesJson] = useState(DEFAULT_CASES)
  const [threshold, setThreshold] = useState("0.5")
  const [suiteName, setSuiteName] = useState("manual-eval")
  const [result, setResult] = useState<EvalRunResponse | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [metrics, setMetrics] = useState<EvalMetricsResponse | null>(null)
  const [datasets, setDatasets] = useState<DatasetResponse[]>([])
  const [datasetName, setDatasetName] = useState("")
  const [evalInput, setEvalInput] = useState("")
  const [evalOutput, setEvalOutput] = useState("")
  const [evalContext, setEvalContext] = useState("")

  useEffect(() => {
    api.getEvalMetrics().then(setMetrics).catch(() => {})
    api.listDatasets().then(setDatasets).catch(() => {})
  }, [])

  const refreshDatasets = useCallback(async () => {
    try {
      const data = await api.listDatasets()
      setDatasets(data)
    } catch {
      // ignore
    }
  }, [])

  const handleRun = async () => {
    setLoading(true)
    setError(null)
    setResult(null)
    try {
      let cases
      try {
        cases = JSON.parse(casesJson)
      } catch {
        throw new Error("Invalid JSON in test cases")
      }
      const data = await api.runEvaluation({
        suiteName,
        evaluators: selectedEvaluators,
        cases,
        threshold: parseFloat(threshold) || 0.5,
      })
      setResult(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Evaluation failed")
    } finally {
      setLoading(false)
    }
  }

  const handleAddDataset = async () => {
    if (!datasetName || !evalInput || !evalOutput) return
    try {
      await api.createDataset(datasetName, [{
        input: evalInput,
        output: evalOutput,
        expectedContext: evalContext ? evalContext.split("\n").filter(Boolean) : undefined,
      }])
      setDatasetName("")
      setEvalInput("")
      setEvalOutput("")
      setEvalContext("")
      await refreshDatasets()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create dataset")
    }
  }

  const formatScore = (score: number) => `${(score * 100).toFixed(0)}%`
  const getScoreColor = (score: number) => score >= 0.7 ? "text-emerald-500" : score >= 0.4 ? "text-amber-500" : "text-red-500"

  const tabs = [
    { id: "run", label: "Run", icon: FlaskConical },
    { id: "results", label: "Results", icon: BarChart3 },
    { id: "datasets", label: "Datasets", icon: Database },
  ]

  return (
    <div className="space-y-6">
      <div className="glass rounded-2xl p-6 flex items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/5 border border-white/10 shadow-inner">
            <FlaskConical className="h-7 w-7 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-black tracking-tight text-white">LLM Evaluation Suite</h1>
            <p className="text-sm text-zinc-500">Run LLM-as-Judge evaluators on model outputs</p>
          </div>
        </div>
      </div>

      <div className="flex gap-1 glass rounded-xl p-1 inline-flex">
        {tabs.map((tab) => {
          const Icon = tab.icon
          return (
            <button key={tab.id} onClick={() => setActiveTab(tab.id)}
              className={cn("flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors",
                activeTab === tab.id ? "bg-emerald-400/20 text-emerald-400" : "text-zinc-500 hover:text-white"
              )}>
              <Icon className="h-4 w-4" />
              {tab.label}
            </button>
          )
        })}
      </div>

      {activeTab === "run" && (
        <div className="space-y-6 animate-fade-in-up">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-6">
              <div className="glass rounded-xl p-6 space-y-4">
                <h2 className="text-lg font-bold flex items-center gap-2 text-white">
                  <FileText className="w-5 h-5" /> Test Cases
                </h2>
                <p className="text-xs text-zinc-500">JSON array of test cases with input, output, expectedContext, and optional groundTruth</p>
                <textarea
                  value={casesJson}
                  onChange={(e) => setCasesJson(e.target.value)}
                  className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-2.5 text-white placeholder-zinc-600 outline-none focus:border-emerald-400/50 font-mono text-sm min-h-[280px]"
                  placeholder='[{ "input": "...", "output": "...", "expectedContext": ["..."] }]'
                />
              </div>
            </div>

            <div className="space-y-6">
              <div className="glass rounded-xl p-6 space-y-4">
                <h2 className="text-lg font-bold text-white">Configuration</h2>
                <div className="space-y-3">
                  <div>
                    <label className="text-xs font-bold uppercase text-zinc-500 mb-1 block">Suite Name</label>
                    <input value={suiteName} onChange={(e) => setSuiteName(e.target.value)} placeholder="manual-eval"
                      className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-2.5 text-white placeholder-zinc-600 outline-none focus:border-emerald-400/50" />
                  </div>
                  <div>
                    <label className="text-xs font-bold uppercase text-zinc-500 mb-1 block">Threshold</label>
                    <input value={threshold} onChange={(e) => setThreshold(e.target.value)} placeholder="0.5" type="number" step="0.1" min="0" max="1"
                      className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-2.5 text-white placeholder-zinc-600 outline-none focus:border-emerald-400/50" />
                  </div>
                  <div>
                    <label className="text-xs font-bold uppercase text-zinc-500 mb-1 block">Evaluators</label>
                    <div className="flex flex-wrap gap-2">
                      {["faithfulness", "hallucination", "relevance", "answer_relevancy", "context_precision", "context_recall", "answer_correctness"].map((name) => (
                        <button
                          key={name}
                          onClick={() => setSelectedEvaluators((prev) =>
                            prev.includes(name) ? prev.filter((e) => e !== name) : [...prev, name]
                          )}
                          className={cn("px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors",
                            selectedEvaluators.includes(name)
                              ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-500"
                              : "bg-white/5 border-white/10 text-zinc-500 hover:text-white hover:border-white/20"
                          )}
                        >
                          {name.replace(/_/g, " ")}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              <button
                onClick={handleRun}
                disabled={loading || selectedEvaluators.length === 0}
                className="w-full px-4 py-3 bg-emerald-400 text-zinc-950 rounded-xl font-bold gap-2 hover:bg-emerald-300 transition-colors disabled:opacity-50 flex items-center justify-center text-base"
              >
                {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Play className="w-5 h-5" />}
                {loading ? "Running..." : "Run Evaluation"}
              </button>
            </div>
          </div>

          {error && (
            <div className="bg-red-500/10 border border-red-500/30 rounded-2xl p-4 text-red-500 text-sm font-medium">
              {error}
            </div>
          )}
        </div>
      )}

      {activeTab === "results" && (
        <div className="space-y-6 animate-fade-in-up">
          {!result ? (
            <div className="glass rounded-xl p-12 text-center">
              <BarChart3 className="w-12 h-12 mx-auto text-zinc-500/40 mb-4" />
              <p className="text-zinc-500 font-medium">Run an evaluation to see results here</p>
            </div>
          ) : (
            <>
              <div className="glass rounded-2xl p-6">
                <div className="flex items-center justify-between mb-6">
                  <div>
                    <h2 className="text-xl font-black text-white">{result.suiteName}</h2>
                    <p className="text-xs text-zinc-500">Run ID: {result.runId.slice(0, 8)}... | {result.totalExamples} cases</p>
                  </div>
                  <span className="px-2 py-0.5 rounded-full text-xs font-medium border bg-zinc-500/20 text-zinc-400 border-zinc-500/30">{result.timestamp}</span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 mb-8">
                  {Object.entries(result.summary).map(([key, value]) => (
                    <div key={key} className="bg-white/5 rounded-xl p-4">
                      <p className="text-[10px] font-bold uppercase text-zinc-500 tracking-widest mb-1">{key.replace(/_/g, " ")}</p>
                      <p className={`text-2xl font-black ${key.endsWith("_avg") || key === "overall_avg" ? getScoreColor(value) : "text-white"}`}>
                        {key.endsWith("_avg") || key === "overall_avg" ? formatScore(value) : value.toFixed(3)}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-4">
                {result.results.map((caseResult) => (
                  <div key={caseResult.exampleIndex} className="glass rounded-xl p-6 space-y-4">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-bold text-zinc-500 mb-1">Input #{caseResult.exampleIndex}</p>
                        <p className="text-sm font-medium text-white truncate">{caseResult.input}</p>
                      </div>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                      {Object.entries(caseResult.results).map(([evalName, detail]) => (
                        <div key={evalName} className={`rounded-xl p-4 border ${
                          detail.passed ? "bg-emerald-500/5 border-emerald-500/20" : "bg-red-500/5 border-red-500/20"
                        }`}>
                          <div className="flex items-center justify-between mb-2">
                            <p className="text-xs font-bold uppercase tracking-widest text-zinc-300">{evalName.replace(/_/g, " ")}</p>
                            {detail.passed ? (
                              <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                            ) : (
                              <XCircle className="w-4 h-4 text-red-500" />
                            )}
                          </div>
                          <p className={`text-lg font-black ${getScoreColor(detail.score)}`}>{formatScore(detail.score)}</p>
                          <p className="text-[10px] text-zinc-500 mt-1">{detail.explanation}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      )}

      {activeTab === "datasets" && (
        <div className="space-y-6 animate-fade-in-up">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="glass rounded-xl p-6 space-y-4">
              <h2 className="text-lg font-bold flex items-center gap-2 text-white">
                <Plus className="w-5 h-5" /> Add Golden Dataset
              </h2>
              <div className="space-y-3">
                <div>
                  <label className="text-xs font-bold uppercase text-zinc-500 mb-1 block">Dataset Name</label>
                  <input value={datasetName} onChange={(e) => setDatasetName(e.target.value)} placeholder="my-golden-dataset"
                    className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-2.5 text-white placeholder-zinc-600 outline-none focus:border-emerald-400/50" />
                </div>
                <div>
                  <label className="text-xs font-bold uppercase text-zinc-500 mb-1 block">Input</label>
                  <input value={evalInput} onChange={(e) => setEvalInput(e.target.value)} placeholder="User question"
                    className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-2.5 text-white placeholder-zinc-600 outline-none focus:border-emerald-400/50" />
                </div>
                <div>
                  <label className="text-xs font-bold uppercase text-zinc-500 mb-1 block">Expected Output</label>
                  <input value={evalOutput} onChange={(e) => setEvalOutput(e.target.value)} placeholder="Expected model answer"
                    className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-2.5 text-white placeholder-zinc-600 outline-none focus:border-emerald-400/50" />
                </div>
                <div>
                  <label className="text-xs font-bold uppercase text-zinc-500 mb-1 block">Context (one per line)</label>
                  <textarea value={evalContext} onChange={(e) => setEvalContext(e.target.value)}
                    className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-2.5 text-white placeholder-zinc-600 outline-none focus:border-emerald-400/50 font-mono text-sm min-h-[80px]"
                    placeholder="Context chunk 1&#10;Context chunk 2" />
                </div>
                <button onClick={handleAddDataset} disabled={!datasetName || !evalInput || !evalOutput}
                  className="w-full px-4 py-2 bg-emerald-400 text-zinc-950 rounded-xl font-medium hover:bg-emerald-300 transition-colors disabled:opacity-50 flex items-center justify-center gap-2">
                  <Plus className="w-4 h-4" /> Add to Datasets
                </button>
              </div>
            </div>

            <div className="glass rounded-xl p-6 space-y-4">
              <h2 className="text-lg font-bold flex items-center gap-2 text-white">
                <Database className="w-5 h-5" /> Existing Datasets
              </h2>
              {datasets.length === 0 ? (
                <p className="text-sm text-zinc-500">No datasets yet. Create one to use as a golden test set.</p>
              ) : (
                <div className="space-y-3 max-h-[400px] overflow-y-auto">
                  {datasets.map((ds) => (
                    <div key={ds.id} className="bg-white/5 rounded-xl p-4 flex items-center justify-between">
                      <div>
                        <p className="font-bold text-sm text-white">{ds.name}</p>
                        <p className="text-xs text-zinc-500">{ds.caseCount} cases | {ds.createdAt?.slice(0, 10)}</p>
                      </div>
                      <span className="px-2 py-0.5 rounded-full text-xs font-medium border bg-zinc-500/20 text-zinc-400 border-zinc-500/30">{ds.caseCount} cases</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
