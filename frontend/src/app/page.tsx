"use client"

import Link from "next/link"
import {
  Brain,
  Activity,
  TrendingUp,
  Shield,
  Zap,
  BarChart3,
  CheckCircle,
  ArrowRight,
  Cpu,
  Gauge,
  AlertTriangle,
  Eye,
  Lock,
  Server,
  Code,
  Users,
  Rocket,
  Github,
  Star,
  ExternalLink,
  ChevronRight
} from "lucide-react"
import { PredictionPlayground } from "@/components/PredictionPlayground"
import { MacBookFrame } from "@/components/ui/device-frame"

const trustedByLogos = [
  "OpenAI", "HuggingFace", "Databricks", "NVIDIA", "Snowflake", "Scale AI"
]

const features = [
  {
    icon: Activity,
    title: "AI-Powered Drift Detection",
    description: "Your models evolve. So should your monitoring. We detect distribution shifts, concept drift, and unseen anomalies using intelligent, adaptive algorithms."
  },
  {
    icon: TrendingUp,
    title: "Live Performance Intelligence",
    description: "Track accuracy, precision, recall, F1 — all in real time. Get instant alerts when performance dips."
  },
  {
    icon: BarChart3,
    title: "Feature-Level Insights",
    description: "Identify problematic features, unstable distributions, or silent degradations — before they impact predictions."
  },
  {
    icon: Shield,
    title: "Data Quality Guardrails",
    description: "Automatic checks for missing values, outliers, schema violations, and broken pipelines."
  },
  {
    icon: Zap,
    title: "Lightning-Fast Observability",
    description: "Millisecond-latency metrics ingestion. Prometheus-native. Grafana-ready."
  },
  {
    icon: AlertTriangle,
    title: "Smart Alerts. Zero Noise.",
    description: "Slack, PagerDuty, Email — delivered only when it really matters."
  }
]

const whyChooseUs = [
  {
    icon: Server,
    title: "Built for Scale",
    description: "Handle millions of predictions across multiple models with no performance hit."
  },
  {
    icon: Shield,
    title: "Built for Reliability",
    description: "99.99% uptime. Instant failover. High-frequency metric scraping."
  },
  {
    icon: Eye,
    title: "Built for Transparency",
    description: "Fully open source. Audit-ready dashboards. No hidden algorithms."
  },
  {
    icon: Rocket,
    title: "Built for Speed",
    description: "Deploy in minutes with Docker, Kubernetes, or our one-line Python SDK."
  }
]

const howItWorks = [
  {
    step: "01",
    title: "Connect Your Model (30 Seconds)",
    description: "Install our lightweight Python SDK or push predictions via REST.",
    code: `from opensight import monitor

monitor.log(features=x, prediction=pred, actual=y)`
  },
  {
    step: "02",
    title: "Set Baselines Automatically",
    description: "We learn your model's normal behavior — no manual tuning needed."
  },
  {
    step: "03",
    title: "Monitor Everything in Real Time",
    description: "Drift, accuracy, latency, data quality, anomalies — all tracked intelligently."
  },
  {
    step: "04",
    title: "Get Alerts Before Users Notice Issues",
    description: "Instant Slack / PagerDuty alerts for drift, spikes, or degradation."
  }
]

const mlopsTeams = [
  "ML Engineers",
  "AI Researchers",
  "Data Scientists",
  "Platform / MLOps Teams",
  "AI Product Teams"
]

const pricingPlans = [
  {
    name: "Free",
    price: "$0",
    period: "forever",
    description: "For individuals & community projects",
    features: [
      "1 Model",
      "10K predictions/day",
      "7-day retention",
      "Real-time metrics",
      "Basic drift detection"
    ],
    cta: "Start Free",
    popular: false
  },
  {
    name: "Pro",
    price: "$19",
    period: "mo",
    description: "For startups & indie AI builders",
    features: [
      "10 Models",
      "500K predictions/day",
      "30-day retention",
      "All drift & quality checks",
      "Slack alerts"
    ],
    cta: "Upgrade",
    popular: true
  },
  {
    name: "Team",
    price: "$59",
    period: "mo",
    description: "For fast-moving AI teams",
    features: [
      "Unlimited Models",
      "Unlimited predictions",
      "90-day retention",
      "SSO, API Keys",
      "Priority support"
    ],
    cta: "Upgrade",
    popular: false
  },
  {
    name: "Enterprise",
    price: "Custom",
    period: "",
    description: "For mission-critical AI workloads",
    features: [
      "Self-hosted or VPC deploy",
      "Custom SLAs",
      "Dedicated support",
      "Audit mode"
    ],
    cta: "Contact Sales",
    popular: false
  }
]

export default function HomePage() {
  return (
    <div className="min-h-screen bg-background">
      {/* Hero Section */}
      <section className="relative pt-32 pb-20 overflow-hidden min-h-screen flex items-center justify-center">
        {/* Background gradient */}
        <div className="absolute inset-0 bg-gradient-to-b from-primary/5 via-transparent to-transparent" />
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[600px] bg-primary/10 rounded-full blur-[120px] -z-10" />
        
        <div className="container mx-auto px-4 relative">
          <div className="max-w-4xl mx-auto text-center">
            <div className="animate-observatory-reveal delay-100 inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 text-primary text-sm font-medium mb-8">
              <Zap className="h-4 w-4" />
              Now with AI-powered anomaly detection
            </div>
            
            <h1 className="animate-observatory-reveal delay-200 landing-header-tight text-5xl md:text-7xl font-bold mb-6 bg-gradient-to-br from-foreground via-foreground to-primary/60 bg-clip-text text-transparent">
              Monitor Your AI Models<br />with Zero Guesswork
            </h1>
            
            <p className="animate-observatory-reveal delay-300 text-xl md:text-2xl text-muted-foreground mb-8 max-w-2xl mx-auto leading-relaxed">
              Supercharge your ML pipelines with <span className="text-foreground font-semibold">real-time drift detection, automated insights, and AI-powered anomaly monitoring</span> — all in one place.
            </p>
            
            <p className="animate-observatory-reveal delay-400 text-sm text-muted-foreground mb-10">
              Production-grade reliability. Open-source freedom. Enterprise performance.
            </p>
            
            <div className="animate-observatory-reveal delay-500 flex flex-col sm:flex-row gap-4 justify-center items-center">
            <Link
              href="/dashboard"
              className="inline-flex items-center justify-center gap-2 px-8 py-4 text-lg font-semibold rounded-full bg-primary text-primary-foreground hover:bg-primary/90 transition-all hover:scale-105 shadow-glow-primary"
            >
              Launch Dashboard
              <ArrowRight className="h-5 w-5" />
            </Link>
            <Link
              href="#playground"
              className="inline-flex items-center justify-center gap-2 px-8 py-4 text-lg font-semibold rounded-full border border-input bg-background hover:bg-muted transition-colors ml-2"
            >
              Try Playground
              <ArrowRight className="h-5 w-5" />
            </Link>
              <Link
                href="https://github.com"
                target="_blank"
                className="inline-flex items-center justify-center gap-2 px-8 py-4 text-lg font-semibold rounded-full border border-input bg-background/50 backdrop-blur-sm hover:bg-muted transition-colors"
              >
                <Github className="h-5 w-5" />
                GitHub Repo
              </Link>
            </div>
            
            <p className="animate-observatory-reveal delay-600 text-sm text-muted-foreground mt-6">
              No credit card required.
            </p>
          </div>
        </div>
      </section>

      {/* AI Playground (Landing MVP) */}
      <section id="playground" className="py-16 bg-muted/10">
        <div className="container mx-auto px-4">
          <div className="text-center mb-8">
            <h2 className="font-display text-3xl md:text-4xl font-bold mb-2">AI Playground</h2>
            <p className="text-muted-foreground">Type prompts and see AI-generated sample outputs with mock/demo data.</p>
          </div>
          <PredictionPlayground className="mx-auto max-w-4xl" />
        </div>
      </section>

      {/* Pricing Preview (Minimalist, premium feel) */}
      <section id="pricing-preview" className="py-16 bg-card/90 border-t">
        <div className="container mx-auto px-4 text-center">
          <h3 className="font-display text-2xl md:text-3xl font-bold mb-2">Pricing</h3>
          <p className="text-muted-foreground mb-6">Simple, transparent, and scalable plans</p>
          <div className="grid md:grid-cols-3 gap-6 max-w-6xl mx-auto">
            {["Free", "Pro", "Team"].map((name, idx) => (
              <div key={name} className="p-6 rounded-2xl border bg-background/70 hover:bg-background/90 transition-colors">
                <div className="flex items-center justify-between mb-4">
                  <span className="font-semibold">{name}</span>
                  <span className="text-xs text-muted-foreground">{idx === 0 ? 'Limited' : idx === 1 ? 'Popular' : 'Flexible'}</span>
                </div>
                <div className="text-2xl font-bold mb-2">${idx === 0 ? '0' : idx === 1 ? '19' : '59'}</div>
                <p className="text-sm text-muted-foreground mb-4">{idx === 0 ? 'Always free for individuals' : idx === 1 ? 'For startups & indie teams' : 'Team collaboration & SSO'}</p>
                <button className="w-full py-2 px-4 rounded-full bg-primary text-primary-foreground font-medium">Choose</button>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Trusted By Section */}
      <section className="py-12 border-y bg-muted/20">
        <div className="container mx-auto px-4">
          <p className="text-center text-sm text-muted-foreground mb-8 font-medium">
            Trusted by Data Teams Worldwide
          </p>
          <div className="flex flex-wrap justify-center items-center gap-8 md:gap-16">
            {trustedByLogos.map((logo) => (
              <div key={logo} className="text-xl md:text-2xl font-bold text-muted-foreground/60 hover:text-foreground/80 transition-colors cursor-default">
                {logo}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Built for the New Era of AI Engineering */}
      <section className="py-24">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="landing-header text-3xl md:text-5xl font-bold mb-4">
              Built for the New Era of AI Engineering
            </h2>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((feature, index) => (
              <div
                key={feature.title}
                className="animate-observatory-reveal p-8 rounded-2xl border bg-card/50 hover:bg-card hover:shadow-xl hover:shadow-primary/5 transition-all group card-glow"
                style={{ animationDelay: `${(index + 1) * 100}ms` }}
              >
                <div className="w-14 h-14 rounded-xl bg-primary/10 flex items-center justify-center mb-5 group-hover:bg-primary/20 transition-colors">
                  <feature.icon className="h-7 w-7 text-primary" />
                </div>
                <h3 className="text-xl font-bold mb-3">{feature.title}</h3>
                <p className="text-muted-foreground leading-relaxed">{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Why Modern AI Teams Choose Us */}
      <section className="py-24 bg-muted/30">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="landing-header text-3xl md:text-5xl font-bold mb-4">
              Why Modern AI Teams Choose Us
            </h2>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {whyChooseUs.map((item, index) => (
              <div
                key={item.title}
                className="animate-observatory-reveal p-8 rounded-2xl bg-background border hover:border-primary/50 transition-all card-glow"
                style={{ animationDelay: `${(index + 1) * 100}ms` }}
              >
                <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center mb-5">
                  <item.icon className="h-6 w-6 text-primary" />
                </div>
                <h3 className="text-xl font-bold mb-3">{item.title}</h3>
                <p className="text-muted-foreground">{item.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Unified Model Monitoring Dashboard */}
      <section className="py-24">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="landing-header text-3xl md:text-5xl font-bold mb-4">
              Unified Model Monitoring Dashboard
            </h2>
            <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
              Minimal, clean, modern UI in the style of Runway + Perplexity.
            </p>
          </div>

          {/* Dashboard Preview with MacBook Frame */}
          <div className="max-w-5xl mx-auto">
            <MacBookFrame>
              <div className="p-8 bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 min-h-[400px]">
                {/* Metrics Grid */}
                <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-8">
                  {[
                    { label: "Data Drift", value: "0.12", color: "text-emerald-400", status: "Good" },
                    { label: "Accuracy", value: "94.2%", color: "text-blue-400", status: "Healthy" },
                    { label: "Latency (p95)", value: "42ms", color: "text-purple-400", status: "Fast" },
                    { label: "Data Quality", value: "98.5%", color: "text-cyan-400", status: "Excellent" },
                    { label: "Alerts", value: "0 Active", color: "text-green-400", status: "Clear" }
                  ].map((stat) => (
                    <div key={stat.label} className="bg-white/5 rounded-xl p-4 border border-white/10">
                      <p className="text-sm text-white/50 mb-1">{stat.label}</p>
                      <p className={`text-2xl font-bold ${stat.color}`}>{stat.value}</p>
                      <p className="text-xs text-white/30 mt-1">{stat.status}</p>
                    </div>
                  ))}
                </div>
                
                {/* Status Bar */}
                <div className="flex items-center justify-between bg-white/5 rounded-xl p-4 border border-white/10">
                  <div className="flex items-center gap-4">
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                      <span className="text-white/70">System Status</span>
                    </div>
                    <span className="text-white/30">|</span>
                    <span className="text-white/50 text-sm">Alerts: 0 Active | 2 Resolved</span>
                  </div>
                  <div className="text-white/50 text-sm">
                    Models Connected: <span className="text-white font-semibold">12</span>
                  </div>
                </div>
                
                {/* Mini Chart Area */}
                <div className="mt-4 bg-white/5 rounded-xl p-4 border border-white/10 h-48 flex items-end justify-between gap-2">
                  {[35, 45, 30, 55, 40, 60, 45, 50, 65, 55, 70, 60, 75, 65, 80, 70, 85, 75, 90, 80].map((height, i) => (
                    <div
                      key={i}
                      className="flex-1 bg-gradient-to-t from-primary/40 to-primary/80 rounded-t-sm"
                      style={{ height: `${height}%` }}
                    />
                  ))}
                </div>
              </div>
            </MacBookFrame>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="py-24 bg-muted/30">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="landing-header text-3xl md:text-5xl font-bold mb-4">
              How It Works
            </h2>
          </div>

          <div className="max-w-4xl mx-auto space-y-12">
            {howItWorks.map((item) => (
              <div key={item.step} className="flex flex-col md:flex-row gap-8">
                <div className="flex-shrink-0">
                  <span className="text-5xl font-bold text-primary/20">{item.step}</span>
                </div>
                <div className="flex-1">
                  <h3 className="text-2xl font-bold mb-3">{item.title}</h3>
                  <p className="text-muted-foreground mb-4">{item.description}</p>
                  {item.code && (
                    <div className="bg-slate-900 rounded-xl p-4 overflow-x-auto border border-slate-700">
                      <pre className="text-sm font-mono text-slate-100">
                        <code>{item.code}</code>
                      </pre>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Built for MLOps */}
      <section className="py-24">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="landing-header text-3xl md:text-5xl font-bold mb-4">
              Built for MLOps, Loved by AI Teams
            </h2>
          </div>

          <div className="flex flex-wrap justify-center gap-4">
            {mlopsTeams.map((team) => (
              <div
                key={team}
                className="px-6 py-3 rounded-full border bg-card hover:bg-primary/5 hover:border-primary/50 transition-all cursor-default"
              >
                <span className="font-medium">{team}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <section id="pricing" className="py-24 bg-muted/30">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="landing-header text-3xl md:text-5xl font-bold mb-4">
              Simple, Transparent Pricing
            </h2>
            <p className="text-xl text-muted-foreground">
              Open-source friendly / SaaS optional
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 max-w-6xl mx-auto">
            {pricingPlans.map((plan) => (
              <div
                key={plan.name}
                className={`p-6 rounded-2xl border transition-all ${
                  plan.popular 
                    ? "border-primary bg-primary/5 shadow-lg scale-105 relative" 
                    : "bg-card hover:border-primary/30"
                }`}
              >
                {plan.popular && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                    <span className="inline-block px-3 py-1 rounded-full bg-primary text-primary-foreground text-xs font-medium">
                      Most Popular
                    </span>
                  </div>
                )}
                <h3 className="text-xl font-bold mb-2">{plan.name}</h3>
                <div className="mb-2">
                  <span className="text-4xl font-bold">{plan.price}</span>
                  {plan.period && <span className="text-muted-foreground">/{plan.period}</span>}
                </div>
                <p className="text-sm text-muted-foreground mb-6">{plan.description}</p>
                <ul className="space-y-3 mb-6">
                  {plan.features.map((feature) => (
                    <li key={feature} className="flex items-center gap-2 text-sm">
                      <CheckCircle className="h-4 w-4 text-primary flex-shrink-0" />
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>
                <Link
                  href="/dashboard"
                  className={`block w-full py-3 px-6 rounded-full text-center font-medium transition-colors ${
                    plan.popular
                      ? "bg-primary text-primary-foreground hover:bg-primary/90"
                      : "border border-input hover:bg-muted"
                  }`}
                >
                  {plan.cta}
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-24 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-r from-primary/20 via-primary/10 to-primary/20" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[400px] bg-primary/30 rounded-full blur-[100px] -z-10" />
        
        <div className="container mx-auto px-4 relative">
          <div className="text-center max-w-3xl mx-auto">
            <h2 className="text-4xl md:text-6xl font-bold mb-6">
              Join the Future of AI Monitoring
            </h2>
            <p className="text-xl text-muted-foreground mb-10">
              Monitor your models with clarity, intelligence, and confidence.
            </p>
            
            <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
              <Link
                href="/dashboard"
                className="inline-flex items-center justify-center gap-2 px-8 py-4 text-lg font-semibold rounded-full bg-primary text-primary-foreground hover:bg-primary/90 transition-all hover:scale-105"
              >
                View Live Demo
                <ExternalLink className="h-5 w-5" />
              </Link>
              <Link
                href="https://github.com"
                target="_blank"
                className="inline-flex items-center justify-center gap-2 px-8 py-4 text-lg font-semibold rounded-full border border-input bg-background hover:bg-muted transition-colors"
              >
                <Code className="h-5 w-5" />
                Install SDK
              </Link>
              <Link
                href="https://github.com"
                target="_blank"
                className="inline-flex items-center justify-center gap-2 px-8 py-4 text-lg font-semibold rounded-full border border-input bg-background hover:bg-muted transition-colors"
              >
                <Star className="h-5 w-5" />
                Star on GitHub
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-12 border-t bg-muted/20">
        <div className="container mx-auto px-4">
          <div className="flex flex-col md:flex-row justify-between items-center gap-6">
            <div className="flex items-center gap-3">
              <Brain className="h-8 w-8 text-primary" />
              <div>
                <span className="text-xl font-bold block">Drift</span>
                <span className="text-sm text-muted-foreground">Open Monitoring for AI Systems</span>
              </div>
            </div>
            
            <div className="flex items-center gap-6 text-sm text-muted-foreground">
              <Link href="#" className="hover:text-foreground transition-colors">Privacy</Link>
              <Link href="#" className="hover:text-foreground transition-colors">Terms</Link>
              <Link href="#" className="hover:text-foreground transition-colors flex items-center gap-1">
                GitHub <ExternalLink className="h-3 w-3" />
              </Link>
              <Link href="#" className="hover:text-foreground transition-colors">Docs</Link>
              <Link href="#" className="hover:text-foreground transition-colors">Support</Link>
            </div>
            
            <p className="text-sm text-muted-foreground">
              © 2026 Drift. All rights reserved.
            </p>
          </div>
        </div>
      </footer>
    </div>
  )
}
