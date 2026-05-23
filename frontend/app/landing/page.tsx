"use client"

import Link from "next/link"
import { motion } from "framer-motion"
import { ArrowRight, Terminal, Activity, Shield, Brain, Zap, Github, ChevronRight } from "lucide-react"

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-background">
      {/* Navigation */}
      <nav className="fixed top-0 left-0 right-0 z-50 border-b border-border/10 bg-background/80 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-primary to-primary" />
            <span className="text-xl font-bold">Darpan</span>
          </div>
          <div className="hidden md:flex items-center gap-8">
            <Link href="#features" className="text-sm text-muted-foreground hover:text-foreground transition-colors">Features</Link>
            <Link href="#pricing" className="text-sm text-muted-foreground hover:text-foreground transition-colors">Pricing</Link>
            <Link href="#docs" className="text-sm text-muted-foreground hover:text-foreground transition-colors">Docs</Link>
          </div>
          <div className="flex items-center gap-3">
            <Link href="/sign-in" className="text-sm text-muted-foreground hover:text-foreground">Login</Link>
            <Link href="/sign-up" className="px-4 py-2 text-sm bg-foreground text-background rounded-md hover:opacity-90 transition-opacity">
              Get Started
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative pt-32 pb-20 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-b from-muted/50 via-transparent to-primary/5" />
        
        <div className="max-w-7xl mx-auto px-6">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            {/* Left - Text */}
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
              className="space-y-8"
            >
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-muted border border-border text-muted-foreground text-sm">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-primary"></span>
                </span>
                v1.0 Now Available
              </div>
              
              <h1 className="text-5xl lg:text-6xl font-bold leading-tight">
                Don't just monitor your models.{" "}
                <span className="bg-gradient-to-r from-primary to-primary bg-clip-text text-transparent">
                  Understand them.
                </span>
              </h1>
              
              <p className="text-lg text-muted-foreground max-w-lg">
                High-fidelity observability for production AI. Detect drift, 
                debug issues, and automate remediation — all in one platform.
              </p>
              
              <div className="flex flex-col sm:flex-row gap-4">
                <Link href="/sign-up" className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-primary text-background font-medium rounded-lg hover:opacity-90 transition-opacity">
                  Start Free <ArrowRight className="h-4 w-4" />
                </Link>
                <Link href="#demo" className="inline-flex items-center justify-center gap-2 px-6 py-3 border border-border rounded-lg hover:bg-muted/50 transition-colors">
                  View Demo
                </Link>
              </div>

              <div className="flex items-center gap-6 text-sm text-muted-foreground">
                <div className="flex items-center gap-2">
                  <Github className="h-4 w-4" />
                  <span>Open Source SDK</span>
                </div>
                <span> SOC2 Compliant</span>
                <span> Enterprise Ready</span>
              </div>
            </motion.div>

            {/* Right - Terminal + Live Card */}
            <motion.div 
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.6, delay: 0.2 }}
              className="grid gap-6"
            >
              {/* Animated Terminal */}
              <div className="bg-card rounded-xl border border-border/30 p-6 font-mono text-sm">
                <div className="flex items-center gap-2 mb-4">
                  <div className="h-3 w-3 rounded-full bg-destructive/80" />
                  <div className="h-3 w-3 rounded-full bg-muted-foreground/80" />
                  <div className="h-3 w-3 rounded-full bg-primary/80" />
                  <span className="ml-2 text-muted-foreground text-xs">bash</span>
                </div>
                <div className="space-y-1">
                  <p><span className="text-muted-foreground">$</span> pip install darpan-sdk</p>
                  <p className="text-muted-foreground">Installing darpan-sdk...</p>
                  <p><span className="text-muted-foreground">$</span> python -c "import darpan; darpan.init()"</p>
                  <p className="text-foreground">✓ Darpan initialized</p>
                  <p><span className="text-muted-foreground">$</span> python app.py</p>
                  <div className="mt-2 animate-pulse">
                    <p className="text-muted-foreground">Monitoring models...</p>
                  </div>
                </div>
              </div>

              {/* Live Metrics Card */}
              <div className="bg-muted/50 rounded-xl border border-border/30 p-6 backdrop-blur-sm">
                <div className="flex items-center justify-between mb-4">
                  <span className="text-sm font-medium">Live Metrics</span>
                  <div className="flex items-center gap-2">
                    <span className="relative flex h-2 w-2">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-2 w-2 bg-primary"></span>
                    </span>
                    <span className="text-xs text-foreground">Healthy</span>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="p-3 rounded-lg bg-muted/50">
                    <div className="text-2xl font-bold">12</div>
                    <div className="text-xs text-muted-foreground">Active Models</div>
                  </div>
                  <div className="p-3 rounded-lg bg-muted/50">
                    <div className="text-2xl font-bold">0.02</div>
                    <div className="text-xs text-muted-foreground">Avg Drift</div>
                  </div>
                  <div className="p-3 rounded-lg bg-muted/50">
                    <div className="text-2xl font-bold">45ms</div>
                    <div className="text-xs text-muted-foreground">Latency (p95)</div>
                  </div>
                  <div className="p-3 rounded-lg bg-muted/50">
                    <div className="text-2xl font-bold text-foreground">0</div>
                    <div className="text-xs text-muted-foreground">Alerts</div>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="py-20 border-t border-border/10">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold mb-4">Everything you need for ML observability</h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              From drift detection to automated remediation — Darpan provides 
              enterprise-grade observability without the enterprise complexity.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            {[
              {
                icon: <Activity className="h-6 w-6" />,
                title: "Real-time Drift Detection",
                description: "Monitor data distribution changes with PSI, KL divergence, and KS tests. Get alerts before issues impact production.",
                color: "cyan"
              },
              {
                icon: <Brain className="h-6 w-6" />,
                title: "LLM Quality Monitoring",
                description: "Track cost, latency, and quality with LLM-as-judge. Monitor RAG systems and multi-agent architectures.",
                color: "magenta"
              },
              {
                icon: <Zap className="h-6 w-6" />,
                title: "Automated Remediation",
                description: "Closed-loop platform that triggers GitHub Actions or Kubernetes rollbacks when drift is detected.",
                color: "lime"
              },
              {
                icon: <Shield className="h-6 w-6" />,
                title: "Edge PII Scrubbing",
                description: "SOC2 & GDPR compliant. All PII is filtered locally in the SDK before data leaves your infrastructure.",
                color: "amber"
              },
              {
                icon: <Terminal className="h-6 w-6" />,
                title: "Zero-Config SDK",
                description: "One-line init() automatically instruments sklearn, PyTorch, and OpenAI. No code changes required.",
                color: "cyan"
              },
              {
                icon: <Activity className="h-6 w-6" />,
                title: "OpenTelemetry Native",
                description: "Full OTel integration with semantic conventions. No vendor lock-in — works with any OTel backend.",
                color: "magenta"
              }
            ].map((feature, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
                className="p-6 rounded-xl border border-border/20 bg-muted/50 hover:bg-muted transition-colors"
              >
                <div className={`h-12 w-12 rounded-lg bg-${feature.color}-500/10 flex items-center justify-center mb-4 text-${feature.color}-400`}>
                  {feature.icon}
                </div>
                <h3 className="text-lg font-semibold mb-2">{feature.title}</h3>
                <p className="text-sm text-muted-foreground">{feature.description}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 border-t border-border/10 bg-gradient-to-b from-transparent to-primary/5">
        <div className="max-w-4xl mx-auto px-6 text-center">
          <h2 className="text-3xl font-bold mb-4">Ready to observability?</h2>
          <p className="text-muted-foreground mb-8">
            Start free, scale as you grow. No credit card required.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link href="/sign-up" className="inline-flex items-center justify-center gap-2 px-8 py-4 bg-primary text-background font-medium rounded-lg hover:opacity-90 transition-opacity">
              Get Started Free <ChevronRight className="h-4 w-4" />
            </Link>
            <Link href="#contact" className="inline-flex items-center justify-center gap-2 px-8 py-4 border border-border rounded-lg hover:bg-muted/50 transition-colors">
              Talk to Sales
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-12 border-t border-border/10">
        <div className="max-w-7xl mx-auto px-6">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <div className="h-6 w-6 rounded-lg bg-gradient-to-br from-primary to-primary" />
              <span className="font-semibold">Darpan</span>
            </div>
            <p className="text-sm text-muted-foreground">
              © 2024 Darpan. Open source under MIT license.
            </p>
            <div className="flex items-center gap-6">
              <Link href="#" className="text-sm text-muted-foreground hover:text-foreground">Privacy</Link>
              <Link href="#" className="text-sm text-muted-foreground hover:text-foreground">Terms</Link>
              <Link href="#" className="text-sm text-muted-foreground hover:text-foreground">Status</Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  )
}