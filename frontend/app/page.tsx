'use client'

import React from 'react'
import Link from 'next/link'
import { SignedIn, SignedOut, SignInButton } from '@clerk/nextjs'
import { 
  Activity, 
  Layers, 
  TrendingUp, 
  Shield, 
  Zap,
  ArrowRight,
  Play
} from 'lucide-react'

const features = [
  {
    icon: Activity,
    title: 'Mirror Differential',
    description: 'Detect model drift with high-fidelity metrics using our proprietary reflection algorithm.'
  },
  {
    icon: TrendingUp,
    title: 'Real-time Monitoring',
    description: 'Live health snapshots with sub-second latency alerts for critical model degradation.'
  },
  {
    icon: Shield,
    title: 'Privacy Guard',
    description: 'Built-in PII detection and privacy profiling to keep your data compliant.'
  },
  {
    icon: Layers,
    title: 'Data Lineage',
    description: 'Track transformations across pipelines with full attribution and audit trails.'
  },
  {
    icon: Zap,
    title: 'Instant Remediation',
    description: 'One-click model rollback and retraining with proven strategies.'
  },
  {
    icon: Activity,
    title: 'Governance',
    description: 'RBAC, audit logs, and compliance reporting out of the box.'
  },
]

export default function HomePage() {
  return (
    <div className="space-y-16">
      {/* Hero Section */}
      <section className="relative py-16 lg:py-24">
        {/* Background glow */}
        <div className="absolute inset-0 overflow-hidden">
          <div className="absolute top-1/4 -left-1/4 w-96 h-96 bg-cyan-500/20 rounded-full blur-3xl" />
          <div className="absolute bottom-1/4 -right-1/4 w-96 h-96 bg-indigo-500/20 rounded-full blur-3xl" />
        </div>

        <div className="relative">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-primary/10 text-primary text-sm font-medium mb-6">
            <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse" />
            Now in Beta
          </div>
          
          <h1 className="font-outfit text-4xl lg:text-6xl font-bold tracking-tight mb-6">
            See your ML models
            <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-indigo-400">
              in real-time
            </span>
          </h1>
          
          <p className="text-lg text-muted-foreground max-w-2xl mb-8">
            Darpan provides high-fidelity observability for production ML models. 
            Detect drift, monitor quality, and ensure model reliability with precision.
          </p>
          
          <div className="flex flex-wrap gap-4">
            <SignedOut>
              <SignInButton>
                <button className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-cyan-500 to-indigo-500 text-white font-medium hover:opacity-90 transition-opacity">
                  <Play className="w-4 h-4" />
                  Start Free
                </button>
              </SignInButton>
            </SignedOut>
            <Link 
              href="/observability"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl border border-border hover:bg-secondary transition-colors"
            >
              View Demo
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section>
        <div className="text-center mb-12">
          <h2 className="font-outfit text-2xl lg:text-3xl font-bold mb-4">
            Everything you need to monitor ML
          </h2>
          <p className="text-muted-foreground max-w-xl mx-auto">
            Comprehensive observability tools designed for modern ML infrastructure.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {features.map((feature, i) => {
            const Icon = feature.icon
            return (
              <div 
                key={i}
                className="group p-6 rounded-2xl border border-border bg-card/50 hover:bg-card hover:border-primary/30 transition-all duration-300"
              >
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-cyan-500/20 to-indigo-500/20 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                  <Icon className="w-6 h-6 text-cyan-400" />
                </div>
                <h3 className="font-outfit font-semibold text-lg mb-2">{feature.title}</h3>
                <p className="text-muted-foreground text-sm">{feature.description}</p>
              </div>
            )
          })}
        </div>
      </section>

      {/* CTA Section */}
      <section className="relative py-16">
        <div className="absolute inset-0 bg-gradient-to-r from-cyan-500/10 to-indigo-500/10 rounded-3xl" />
        <div className="relative text-center py-16 px-8">
          <h2 className="font-outfit text-2xl lg:text-3xl font-bold mb-4">
            Ready to see your model&apos;s reflection?
          </h2>
          <p className="text-muted-foreground max-w-xl mx-auto mb-8">
            Join teams using Darpan to monitor hundreds of models in production.
          </p>
          <SignedOut>
            <SignInButton>
              <button className="inline-flex items-center gap-2 px-8 py-4 rounded-xl bg-gradient-to-r from-cyan-500 to-indigo-500 text-white font-medium hover:opacity-90 transition-opacity">
                Get Started Free
                <ArrowRight className="w-5 h-5" />
              </button>
            </SignInButton>
          </SignedOut>
          <SignedIn>
            <Link 
              href="/dashboard"
              className="inline-flex items-center gap-2 px-8 py-4 rounded-xl bg-gradient-to-r from-cyan-500 to-indigo-500 text-white font-medium hover:opacity-90 transition-opacity"
            >
              Go to Dashboard
              <ArrowRight className="w-5 h-5" />
            </Link>
          </SignedIn>
        </div>
      </section>
    </div>
  )
}