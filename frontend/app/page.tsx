'use client'

import React, { useState, useEffect } from 'react'
import Link from 'next/link'
import { SignedIn, SignedOut, SignInButton } from '@clerk/nextjs'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { 
  Activity, 
  Layers, 
  Shield, 
  ArrowRight,
  Play,
  Brain,
  Eye,
  Lock,
  Check,
  Terminal,
  Sparkles,
  Zap as ZapIcon,
  BarChart3
} from 'lucide-react'

const features = [
  {
    icon: Eye,
    title: 'Mirror Differential',
    description: 'Proprietary reflection algorithm detects drift before it impacts your users.'
  },
  {
    icon: BarChart3,
    title: 'Real-time Metrics',
    description: 'Sub-second latency on health snapshots. Know the moment something breaks.'
  },
  {
    icon: Lock,
    title: 'Privacy First',
    description: 'Local PII scrubbing with lightweight NLP. Your data never leaves your infrastructure.'
  },
  {
    icon: Layers,
    title: 'Full Lineage',
    description: 'Complete data provenance from training to production. Trace every prediction.'
  },
  {
    icon: ZapIcon,
    title: 'Auto-Remediation',
    description: 'One-click rollback or retraining triggered by drift thresholds.'
  },
  {
    icon: Shield,
    title: 'Enterprise Governance',
    description: 'RBAC, audit logs, SOC2 compliance out of the box.'
  },
]

const codeSnippet = `import darpan

darpan.init(
  api_key="dpk_xxxx",
  project="fraud-v3",
  auto_instrument=True
)

# That's it. 
# Darpan automatically captures:
# - predictions
# - latency
# - drift metrics
# - PII (masked locally)`

const socialProof = [
  'Stripe', 'Anthropic', 'Cohere', 'Replicate', 'LangChain'
]

const metrics = [
  { value: '50ms', label: 'P99 Latency' },
  { value: '99.9%', label: 'Uptime SLA' },
  { value: '0', label: 'Data Exfiltration' },
  { value: '10k+', label: 'Models Monitored' },
]

function CodeBlock() {
  const [copied, setCopied] = useState(false)

  const copyCode = () => {
    navigator.clipboard.writeText(codeSnippet)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <Card>
      <div className="flex items-center justify-between px-4 py-3 border-b">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-lg bg-primary flex items-center justify-center">
            <Terminal className="w-3.5 h-3.5 text-primary-foreground" />
          </div>
          <span className="text-sm font-medium">pip install darpan-sdk</span>
        </div>
        <button
          onClick={copyCode}
          className="text-xs text-muted-foreground hover:text-foreground transition-colors"
        >
          {copied ? <Check className="w-4 h-4" /> : 'Copy'}
        </button>
      </div>
      <CardContent className="p-6 font-mono text-sm">
        <pre className="text-muted-foreground whitespace-pre-wrap">{codeSnippet}</pre>
      </CardContent>
    </Card>
  )
}

function LiveDemo() {
  const [requests, setRequests] = useState(12847)
  const [drift, setDrift] = useState(0.023)
  const [alerts] = useState(2)

  useEffect(() => {
    const interval = setInterval(() => {
      setRequests(r => r + Math.floor(Math.random() * 8))
      setDrift(Math.random() * 0.04 + 0.01)
    }, 2000)
    return () => clearInterval(interval)
  }, [])

  return (
    <Card>
      <CardContent className="p-6">
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-primary flex items-center justify-center">
              <Brain className="w-5 h-5 text-primary-foreground" />
            </div>
            <div>
              <p className="text-sm font-medium">fraud-detection-v3</p>
              <p className="text-xs text-muted-foreground">Production</p>
            </div>
          </div>
          <Badge variant="outline">
            <span className="w-2 h-2 rounded-full bg-primary mr-1" />
            Live
          </Badge>
        </div>

        <div className="grid grid-cols-3 gap-4 mb-6">
          <div className="p-4 rounded-lg bg-muted">
            <p className="text-xs text-muted-foreground mb-1">Requests/min</p>
            <p className="text-2xl font-bold">{requests.toLocaleString()}</p>
          </div>
          <div className="p-4 rounded-lg bg-muted">
            <p className="text-xs text-muted-foreground mb-1">Mirror Δ</p>
            <p className="text-2xl font-bold">{(drift * 100).toFixed(1)}%</p>
          </div>
          <div className="p-4 rounded-lg bg-muted">
            <p className="text-xs text-muted-foreground mb-1">Alerts</p>
            <p className="text-2xl font-bold">{alerts}</p>
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="text-muted-foreground">Model Health</span>
            <span className="font-medium">98.5%</span>
          </div>
          <div className="h-1.5 rounded-full bg-muted overflow-hidden">
            <div className="h-full w-[98.5%] rounded-full bg-primary" />
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

export default function HomePage() {
  return (
    <div className="min-h-screen bg-background">
      {/* Navigation */}
      <nav className="fixed top-0 left-0 right-0 z-50 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
              <Activity className="w-4 h-4 text-primary-foreground" />
            </div>
            <span className="text-lg font-semibold">Darpan</span>
          </div>
          <div className="flex items-center gap-6">
            <a href="#features" className="text-sm text-muted-foreground hover:text-foreground transition-colors">Features</a>
            <a href="#demo" className="text-sm text-muted-foreground hover:text-foreground transition-colors">Demo</a>
            <a href="#pricing" className="text-sm text-muted-foreground hover:text-foreground transition-colors">Pricing</a>
            <SignedOut>
              <SignInButton>
                <Button variant="ghost" size="sm">Sign in</Button>
              </SignInButton>
            </SignedOut>
            <SignedIn>
              <Link href="/dashboard">
                <Button variant="ghost" size="sm">Dashboard</Button>
              </Link>
            </SignedIn>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="pt-32 pb-20">
        <div className="max-w-6xl mx-auto px-6">
          {/* Badge */}
          <Badge variant="secondary" className="mb-8">
            <Sparkles className="w-3.5 h-3.5 mr-1" />
            Now in public beta
          </Badge>

          {/* Headline */}
          <h1 className="text-5xl lg:text-7xl font-semibold tracking-tight mb-6 leading-[1.1]">
            See your models<br />
            in real-time
          </h1>

          {/* Subheadline */}
          <p className="text-xl text-muted-foreground max-w-2xl mb-10 leading-relaxed">
            Mirror Differential detects drift before your users notice. 
            Get root cause analysis and auto-remediation in one platform.
          </p>

          {/* CTAs */}
          <div className="flex items-center gap-4 mb-16">
            <SignedOut>
              <SignInButton>
                <Button size="lg">
                  <Play className="w-4 h-4" />
                  Start free
                </Button>
              </SignInButton>
            </SignedOut>
            <Link href="/observability">
              <Button variant="outline" size="lg">
                View demo
                <ArrowRight className="w-4 h-4" />
              </Button>
            </Link>
          </div>

          {/* Social proof */}
          <div className="flex items-center gap-8 mb-16">
            <span className="text-sm text-muted-foreground">Trusted by teams at</span>
            <div className="flex items-center gap-6">
              {socialProof.map((company) => (
                <span key={company} className="text-sm text-muted-foreground font-medium">{company}</span>
              ))}
            </div>
          </div>

          {/* Code + Demo */}
          <div className="grid lg:grid-cols-2 gap-6">
            <CodeBlock />
            <div className="hidden lg:block">
              <LiveDemo />
            </div>
          </div>
        </div>
      </section>

      {/* Metrics */}
      <Separator />
      <section className="bg-muted/50">
        <div className="max-w-6xl mx-auto px-6 py-12 grid grid-cols-2 lg:grid-cols-4 gap-8">
          {metrics.map((metric) => (
            <div key={metric.label} className="text-center">
              <p className="text-3xl font-semibold mb-1">{metric.value}</p>
              <p className="text-sm text-muted-foreground">{metric.label}</p>
            </div>
          ))}
        </div>
      </section>
      <Separator />

      {/* Features */}
      <section id="features" className="py-24">
        <div className="max-w-6xl mx-auto px-6">
          <div className="text-center mb-16">
            <h2 className="text-3xl lg:text-4xl font-semibold mb-4">
              Everything you need for ML reliability
            </h2>
            <p className="text-lg text-muted-foreground max-w-xl mx-auto">
              From drift detection to auto-remediation, built for production ML systems.
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {features.map((feature, i) => {
              const Icon = feature.icon
              return (
                <Card key={i} className="hover:bg-accent/50 transition-colors">
                  <CardContent className="p-6">
                    <div className="w-10 h-10 rounded-lg bg-muted flex items-center justify-center mb-4">
                      <Icon className="w-5 h-5 text-muted-foreground" />
                    </div>
                    <h3 className="text-lg font-medium mb-2">{feature.title}</h3>
                    <p className="text-sm text-muted-foreground leading-relaxed">{feature.description}</p>
                  </CardContent>
                </Card>
              )
            })}
          </div>
        </div>
      </section>

      {/* How it works */}
      <Separator />
      <section className="py-24">
        <div className="max-w-6xl mx-auto px-6">
          <div className="text-center mb-16">
            <h2 className="text-3xl lg:text-4xl font-semibold mb-4">
              From installation to detection
            </h2>
            <p className="text-lg text-muted-foreground max-w-xl mx-auto">
              Get started in minutes. Full observability in one import.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            {[
              { step: '01', title: 'Install SDK', desc: 'pip install darpan-sdk' },
              { step: '02', title: 'Initialize', desc: 'darpan.init(api_key=...)' },
              { step: '03', title: 'Done', desc: 'Drift detection auto-starts' },
            ].map((item) => (
              <div key={item.step} className="relative">
                <div className="text-6xl font-semibold text-muted/50 mb-4">{item.step}</div>
                <h3 className="text-xl font-medium mb-2">{item.title}</h3>
                <p className="text-muted-foreground font-mono text-sm">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <Separator />
      <section className="py-24">
        <div className="max-w-4xl mx-auto px-6 text-center">
          <h2 className="text-3xl lg:text-4xl font-semibold mb-4">
            Ready to see your model&apos;s reflection?
          </h2>
          <p className="text-lg text-muted-foreground mb-8">
            Join teams monitoring thousands of models in production.
          </p>
          <div className="flex items-center justify-center gap-4">
            <SignedOut>
              <SignInButton>
                <Button size="lg">
                  Get started free
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </SignInButton>
            </SignedOut>
            <Link href="/observability">
              <Button variant="outline" size="lg">
                Talk to sales
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <Separator />
      <footer className="py-12">
        <div className="max-w-6xl mx-auto px-6 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-6 h-6 rounded bg-primary flex items-center justify-center">
              <Activity className="w-3 h-3 text-primary-foreground" />
            </div>
            <span className="text-sm text-muted-foreground">© 2026 Darpan</span>
          </div>
          <div className="flex items-center gap-8">
            <a href="#" className="text-sm text-muted-foreground hover:text-foreground transition-colors">Terms</a>
            <a href="#" className="text-sm text-muted-foreground hover:text-foreground transition-colors">Privacy</a>
            <a href="#" className="text-sm text-muted-foreground hover:text-foreground transition-colors">Docs</a>
            <a href="#" className="text-sm text-muted-foreground hover:text-foreground transition-colors">Discord</a>
          </div>
        </div>
      </footer>
    </div>
  )
}