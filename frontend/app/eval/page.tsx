"use client"

import { useEffect, useState, useCallback } from "react"
import { FlaskConical, CheckCircle2, XCircle, Play, Database, Plus, Loader2, FileText, BarChart3 } from "lucide-react"
import { api, type EvalRunResponse, type EvalMetricsResponse, type DatasetResponse } from "@/lib/api"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Input } from "@/components/ui/input"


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

  return (
    <div className="w-full max-w-[1600px] mx-auto py-4 sm:py-6 space-y-6">
      <div className="bg-card border rounded-3xl border-border/40 p-6 flex items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-secondary text-foreground border border-border shadow-inner">
            <FlaskConical className="h-7 w-7" />
          </div>
          <div>
            <h1 className="text-2xl font-black tracking-tight text-foreground">LLM Evaluation Suite</h1>
            <p className="text-sm text-muted-foreground">Run LLM-as-Judge evaluators on model outputs</p>
          </div>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <div className="bg-card rounded-2xl p-1.5 border border-border/40 inline-flex">
          <TabsList className="bg-transparent border-none gap-1">
            <TabsTrigger value="run" className="rounded-xl data-[state=active]:bg-card border data-[state=active]:shadow-md gap-2 px-6">
              <Play className="w-4 h-4" /> Run Evaluation
            </TabsTrigger>
            <TabsTrigger value="datasets" className="rounded-xl data-[state=active]:bg-card border data-[state=active]:shadow-md gap-2 px-6">
              <Database className="w-4 h-4" /> Golden Datasets
            </TabsTrigger>
            <TabsTrigger value="results" className="rounded-xl data-[state=active]:bg-card border data-[state=active]:shadow-md gap-2 px-6">
              <BarChart3 className="w-4 h-4" /> Results
            </TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="run" className="space-y-6 animate-fade-in-up">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-6">
              <Card className="border-border/40 p-6 space-y-4">
                <h2 className="text-lg font-bold flex items-center gap-2">
                  <FileText className="w-5 h-5" /> Test Cases
                </h2>
                <p className="text-xs text-muted-foreground">JSON array of test cases with input, output, expectedContext, and optional groundTruth</p>
                <Textarea
                  value={casesJson}
                  onChange={(e) => setCasesJson(e.target.value)}
                  className="font-mono text-xs min-h-[280px]"
                  placeholder='[{ "input": "...", "output": "...", "expectedContext": ["..."] }]'
                />
              </Card>
            </div>

            <div className="space-y-6">
              <Card className="border-border/40 p-6 space-y-4">
                <h2 className="text-lg font-bold">Configuration</h2>
                <div className="space-y-3">
                  <div>
                    <label className="text-xs font-bold uppercase text-muted-foreground mb-1 block">Suite Name</label>
                    <Input value={suiteName} onChange={(e) => setSuiteName(e.target.value)} placeholder="manual-eval" />
                  </div>
                  <div>
                    <label className="text-xs font-bold uppercase text-muted-foreground mb-1 block">Threshold</label>
                    <Input value={threshold} onChange={(e) => setThreshold(e.target.value)} placeholder="0.5" type="number" step="0.1" min="0" max="1" />
                  </div>
                  <div>
                    <label className="text-xs font-bold uppercase text-muted-foreground mb-1 block">Evaluators</label>
                    <div className="flex flex-wrap gap-2">
                      {["faithfulness", "hallucination", "relevance", "answer_relevancy", "context_precision", "context_recall", "answer_correctness"].map((name) => (
                        <button
                          key={name}
                          onClick={() => setSelectedEvaluators((prev) =>
                            prev.includes(name) ? prev.filter((e) => e !== name) : [...prev, name]
                          )}
                          className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors ${
                            selectedEvaluators.includes(name)
                              ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-500"
                              : "bg-muted/50 border-border/40 text-muted-foreground hover:border-border"
                          }`}
                        >
                          {name.replace(/_/g, " ")}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </Card>

              <Button
                onClick={handleRun}
                disabled={loading || selectedEvaluators.length === 0}
                className="w-full h-12 rounded-xl text-base font-bold gap-2"
              >
                {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Play className="w-5 h-5" />}
                {loading ? "Running..." : "Run Evaluation"}
              </Button>
            </div>
          </div>

          {error && (
            <div className="bg-red-500/10 border border-red-500/30 rounded-2xl p-4 text-red-500 text-sm font-medium">
              {error}
            </div>
          )}
        </TabsContent>

        <TabsContent value="results" className="space-y-6 animate-fade-in-up">
          {!result ? (
            <Card className="border-border/40 p-12 text-center">
              <BarChart3 className="w-12 h-12 mx-auto text-muted-foreground/40 mb-4" />
              <p className="text-muted-foreground font-medium">Run an evaluation to see results here</p>
            </Card>
          ) : (
            <>
              <div className="bg-card border rounded-3xl border-border/30 p-6">
                <div className="flex items-center justify-between mb-6">
                  <div>
                    <h2 className="text-xl font-black">{result.suiteName}</h2>
                    <p className="text-xs text-muted-foreground">Run ID: {result.runId.slice(0, 8)}... | {result.totalExamples} cases</p>
                  </div>
                  <Badge variant="outline" className="text-xs">{result.timestamp}</Badge>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 mb-8">
                  {Object.entries(result.summary).map(([key, value]) => (
                    <div key={key} className="bg-muted/30 rounded-xl p-4">
                      <p className="text-[10px] font-bold uppercase text-muted-foreground tracking-widest mb-1">{key.replace(/_/g, " ")}</p>
                      <p className={`text-2xl font-black ${key.endsWith("_avg") || key === "overall_avg" ? getScoreColor(value) : "text-foreground"}`}>
                        {key.endsWith("_avg") || key === "overall_avg" ? formatScore(value) : value.toFixed(3)}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-4">
                {result.results.map((caseResult) => (
                  <Card key={caseResult.exampleIndex} className="border-border/40 p-6 space-y-4">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-bold text-muted-foreground mb-1">Input #{caseResult.exampleIndex}</p>
                        <p className="text-sm font-medium truncate">{caseResult.input}</p>
                      </div>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                      {Object.entries(caseResult.results).map(([evalName, detail]) => (
                        <div key={evalName} className={`rounded-xl p-4 border ${
                          detail.passed ? "bg-emerald-500/5 border-emerald-500/20" : "bg-red-500/5 border-red-500/20"
                        }`}>
                          <div className="flex items-center justify-between mb-2">
                            <p className="text-xs font-bold uppercase tracking-widest">{evalName.replace(/_/g, " ")}</p>
                            {detail.passed ? (
                              <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                            ) : (
                              <XCircle className="w-4 h-4 text-red-500" />
                            )}
                          </div>
                          <p className={`text-lg font-black ${getScoreColor(detail.score)}`}>{formatScore(detail.score)}</p>
                          <p className="text-[10px] text-muted-foreground mt-1">{detail.explanation}</p>
                        </div>
                      ))}
                    </div>
                  </Card>
                ))}
              </div>
            </>
          )}
        </TabsContent>

        <TabsContent value="datasets" className="space-y-6 animate-fade-in-up">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card className="border-border/40 p-6 space-y-4">
              <h2 className="text-lg font-bold flex items-center gap-2">
                <Plus className="w-5 h-5" /> Add Golden Dataset
              </h2>
              <div className="space-y-3">
                <div>
                  <label className="text-xs font-bold uppercase text-muted-foreground mb-1 block">Dataset Name</label>
                  <Input value={datasetName} onChange={(e) => setDatasetName(e.target.value)} placeholder="my-golden-dataset" />
                </div>
                <div>
                  <label className="text-xs font-bold uppercase text-muted-foreground mb-1 block">Input</label>
                  <Input value={evalInput} onChange={(e) => setEvalInput(e.target.value)} placeholder="User question" />
                </div>
                <div>
                  <label className="text-xs font-bold uppercase text-muted-foreground mb-1 block">Expected Output</label>
                  <Input value={evalOutput} onChange={(e) => setEvalOutput(e.target.value)} placeholder="Expected model answer" />
                </div>
                <div>
                  <label className="text-xs font-bold uppercase text-muted-foreground mb-1 block">Context (one per line)</label>
                  <Textarea value={evalContext} onChange={(e) => setEvalContext(e.target.value)} className="min-h-[80px]" placeholder="Context chunk 1&#10;Context chunk 2" />
                </div>
                <Button onClick={handleAddDataset} disabled={!datasetName || !evalInput || !evalOutput} className="w-full gap-2">
                  <Plus className="w-4 h-4" /> Add to Datasets
                </Button>
              </div>
            </Card>

            <Card className="border-border/40 p-6 space-y-4">
              <h2 className="text-lg font-bold flex items-center gap-2">
                <Database className="w-5 h-5" /> Existing Datasets
              </h2>
              {datasets.length === 0 ? (
                <p className="text-sm text-muted-foreground">No datasets yet. Create one to use as a golden test set.</p>
              ) : (
                <div className="space-y-3 max-h-[400px] overflow-y-auto">
                  {datasets.map((ds) => (
                    <div key={ds.id} className="bg-muted/30 rounded-xl p-4 flex items-center justify-between">
                      <div>
                        <p className="font-bold text-sm">{ds.name}</p>
                        <p className="text-xs text-muted-foreground">{ds.caseCount} cases | {ds.createdAt?.slice(0, 10)}</p>
                      </div>
                      <Badge variant="secondary" className="text-xs">{ds.caseCount} cases</Badge>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  )
}
