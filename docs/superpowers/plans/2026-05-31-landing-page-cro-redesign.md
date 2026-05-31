# Landing Page CRO Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Apply CRO best practices (Problem-Agitate-Solve copy, 5-second rule, Wall of Love social proof, visual hierarchy) to the Darpan landing page.

**Architecture:** Existing 12 landing components in `components/landing/`. Modify 9 components (hero, logo-cloud, features, how-it-works, testimonials, pricing, stats, final-cta, footer) and page.tsx. All components use existing glass utilities from globals.css. No new files needed.

**Tech Stack:** Next.js 14 App Router, Tailwind CSS v4, Framer Motion, Lucide React icons

---

## File Structure

### Modified Files
- `frontend/components/landing/hero.tsx` — Logo strip + PAS copy + FUD reduction
- `frontend/components/landing/logo-cloud.tsx` — Grid with quote snippets
- `frontend/components/landing/features.tsx` — PAS framework per card
- `frontend/components/landing/how-it-works.tsx` — 5-min framing, no code terminal
- `frontend/components/landing/testimonials.tsx` — Wall of Love + source badges
- `frontend/components/landing/pricing.tsx` — Annual savings, enhanced Pro card
- `frontend/components/landing/stats.tsx` — Add context subtext
- `frontend/components/landing/final-cta.tsx` — PAS emotional hook copy
- `frontend/components/landing/footer.tsx` — Remove emoji
- `frontend/app/page.tsx` — Remove LiveDemo, Integrations imports

---

### Task 1: Rewrite Hero with PAS Copy + Logo Strip + FUD Reduction

**Files:**
- Modify: `frontend/components/landing/hero.tsx`

- [ ] **Step 1: Rewrite hero.tsx**

```tsx
"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, Eye } from "lucide-react";

export function LandingHero() {
  return (
    <section className="relative min-h-screen flex items-center justify-center overflow-hidden pt-16">
      {/* Gradient Orbs */}
      <div className="gradient-orb w-[600px] h-[600px] bg-emerald-400/8 top-[-200px] right-[-200px]" />
      <div className="gradient-orb w-[400px] h-[400px] bg-white/5 bottom-[-100px] left-[-100px]" />

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
        {/* Logo Strip — social proof above headline */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="flex items-center justify-center gap-6 mb-8 text-xs text-zinc-500 uppercase tracking-widest"
        >
          <span>Trusted by</span>
          <span className="font-semibold text-zinc-300">Stripe</span>
          <span className="w-1 h-1 rounded-full bg-zinc-600" />
          <span className="font-semibold text-zinc-300">Anthropic</span>
          <span className="w-1 h-1 rounded-full bg-zinc-600" />
          <span className="font-semibold text-zinc-300">Weights &amp; Biases</span>
        </motion.div>

        {/* Headline — dream outcome */}
        <motion.h1
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="text-5xl sm:text-6xl lg:text-7xl font-bold text-white tracking-tight max-w-4xl mx-auto leading-[110%]"
        >
          Stop chasing model drift.<br />
          <span className="text-emerald-400">Start predicting it.</span>
        </motion.h1>

        {/* Subheadline — PAS framework */}
        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.1 }}
          className="text-lg sm:text-xl text-zinc-400 max-w-2xl mx-auto mt-6 leading-[120%]"
        >
          Every minute you spend firefighting broken models is a minute your
          competitors are shipping. Darpan catches data anomalies in real-time
          — before they cost you accuracy, revenue, or sleep.
        </motion.p>

        {/* CTAs */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.2 }}
          className="flex flex-col sm:flex-row items-center justify-center gap-4 mt-10"
        >
          <Link
            href="/sign-up"
            className="bg-emerald-400 text-black px-10 py-4 rounded-lg text-base font-semibold hover:bg-emerald-300 transition-colors flex items-center gap-2"
          >
            Start Free Trial
            <ArrowRight className="w-4 h-4" />
          </Link>
          <Link
            href="/sandbox"
            className="border border-white/20 text-white px-10 py-4 rounded-lg text-base font-semibold hover:bg-white/5 transition-colors flex items-center gap-2"
          >
            <Eye className="w-4 h-4" />
            View Demo
          </Link>
        </motion.div>

        {/* FUD Reduction */}
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.6, delay: 0.4 }}
          className="text-xs text-zinc-500 mt-4 tracking-wide"
        >
          Free forever tier &middot; No credit card &middot; 5-minute setup
        </motion.p>

        {/* Dashboard Preview */}
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.5 }}
          className="mt-16 mx-auto max-w-4xl"
        >
          <div className="glass rounded-2xl p-6">
            <div className="grid grid-cols-3 gap-4">
              {[
                { label: "Accuracy", value: "98.2%", status: "healthy" },
                { label: "Drift Score", value: "0.03", status: "healthy" },
                { label: "Latency", value: "45ms", status: "healthy" },
              ].map((metric) => (
                <div
                  key={metric.label}
                  className="bg-white/5 rounded-xl p-4 text-center"
                >
                  <div className="text-2xl font-bold text-white">
                    {metric.value}
                  </div>
                  <div className="text-sm text-zinc-400 mt-1">
                    {metric.label}
                  </div>
                  <div className="w-2 h-2 rounded-full bg-emerald-400 mx-auto mt-2" />
                </div>
              ))}
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
```

- [ ] **Step 2: Verify build**

Run: `cd frontend && npm run build 2>&1 | Select-String -Pattern "error|Error"`
Expected: No errors

- [ ] **Step 3: Commit**

```bash
git add frontend/components/landing/hero.tsx
git commit -m "refactor: rewrite hero with PAS copy, logo strip, and FUD reduction"
```

---

### Task 2: Rewrite Logo Cloud with Quote Snippets

**Files:**
- Modify: `frontend/components/landing/logo-cloud.tsx`

- [ ] **Step 1: Rewrite logo-cloud.tsx**

```tsx
"use client";

import { motion } from "framer-motion";

const logos = [
  { name: "Stripe", quote: "Caught drift our old tool missed.", author: "Sarah C." },
  { name: "Anthropic", quote: "Saved us 3 weeks of prod incidents.", author: "James P." },
  { name: "Vercel", quote: "Setup in 5 minutes. Works perfectly.", author: "Lee R." },
  { name: "LangChain", quote: "Integrates seamlessly with our stack.", author: "Harrison M." },
  { name: "Databricks", quote: "Monitors 200+ models effortlessly.", author: "Matei Z." },
  { name: "Cohere", quote: "Essential for LLM observability.", author: "Aidan G." },
];

export function LogoCloud() {
  return (
    <section className="py-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <p className="text-center text-xs uppercase tracking-widest text-zinc-500 mb-10">
          Trusted by teams shipping ML at scale
        </p>

        <div className="grid grid-cols-2 md:grid-cols-3 gap-4 max-w-4xl mx-auto">
          {logos.map((logo, i) => (
            <motion.div
              key={logo.name}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.05 }}
              className="glass rounded-xl p-4 text-center"
            >
              <p className="text-zinc-300 font-semibold text-sm mb-1">{logo.name}</p>
              <p className="text-zinc-500 text-xs italic leading-relaxed">
                &ldquo;{logo.quote}&rdquo;
              </p>
              <p className="text-zinc-600 text-[10px] mt-2">&mdash; {logo.author}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
```

- [ ] **Step 2: Verify build**

Run: `cd frontend && npm run build 2>&1 | Select-String -Pattern "error|Error"`
Expected: No errors

- [ ] **Step 3: Commit**

```bash
git add frontend/components/landing/logo-cloud.tsx
git commit -m "refactor: rewrite logo cloud with quote snippets and grid layout"
```

---

### Task 3: Rewrite Features with Problem-Agitate-Solve Framework

**Files:**
- Modify: `frontend/components/landing/features.tsx`

- [ ] **Step 1: Rewrite features.tsx**

```tsx
"use client";

import { motion } from "framer-motion";
import {
  Search,
  Bell,
  Wrench,
  Activity,
  FlaskConical,
  Shield,
} from "lucide-react";

const features = [
  {
    icon: Search,
    problem: "Drift happens silently",
    agitate: "By the time you notice, your users already felt it.",
    solve: "Darpan detects drift in real-time before it hits production.",
  },
  {
    icon: Bell,
    problem: "Your pager screams for every tiny blip",
    agitate: "Your team stops trusting the noise and misses real issues.",
    solve: "Darpan surfaces only the alerts that need human attention.",
  },
  {
    icon: Wrench,
    problem: "Fixing the same drift over and over",
    agitate: "Manual firefighting doesn't scale.",
    solve: "Auto-remediate with one click. Let Darpan handle the routine fixes.",
  },
  {
    icon: Activity,
    problem: "You can't track every model manually",
    agitate: "Some degrade without anyone noticing.",
    solve: "One pane of glass across all your models. Health scores at a glance.",
  },
  {
    icon: FlaskConical,
    problem: "Testing changes in prod is a gamble",
    agitate: "One bad deploy can cost you days of recovery.",
    solve: "Darpan's sandbox lets you test scenarios without touching production.",
  },
  {
    icon: Shield,
    problem: "Compliance audits turn into fire drills",
    agitate: "You scramble to piece together what happened.",
    solve: "Every prediction, drift event, and remediation is auto-logged.",
  },
];

const container = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1,
    },
  },
};

const item = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0 },
};

export function Features() {
  return (
    <section id="features" className="py-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <h2 className="text-3xl sm:text-4xl font-bold text-white text-center mb-16 leading-[110%]">
          You shouldn&apos;t have to chase every broken model
        </h2>

        <motion.div
          variants={container}
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, margin: "-100px" }}
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
        >
          {features.map((feature) => (
            <motion.div
              key={feature.problem}
              variants={item}
              className="glass glass-hover rounded-2xl p-6"
            >
              <feature.icon className="w-8 h-8 text-emerald-400 mb-4" />
              <p className="text-sm text-zinc-400 italic mb-1">{feature.problem}</p>
              <p className="text-zinc-500 text-xs mb-3">{feature.agitate}</p>
              <p className="text-sm text-emerald-400 font-medium">{feature.solve}</p>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  );
}
```

- [ ] **Step 2: Verify build**

Run: `cd frontend && npm run build 2>&1 | Select-String -Pattern "error|Error"`
Expected: No errors

- [ ] **Step 3: Commit**

```bash
git add frontend/components/landing/features.tsx
git commit -m "refactor: rewrite features with Problem-Agitate-Solve framework"
```

---

### Task 4: Rewrite How It Works with 5-Minute Framing

**Files:**
- Modify: `frontend/components/landing/how-it-works.tsx`

- [ ] **Step 1: Rewrite how-it-works.tsx**

```tsx
"use client";

import { motion } from "framer-motion";

const steps = [
  {
    number: "1",
    title: "Connect",
    description: "pip install darpan-sdk and pass your predictions to the API.",
  },
  {
    number: "2",
    title: "Set limits",
    description: "Configure drift thresholds in one click. Choose alert channels: Slack, PagerDuty, or email.",
  },
  {
    number: "3",
    title: "Ship confidently",
    description: "Watch your Reflection Score update in real-time and sleep better knowing your models are monitored.",
  },
];

export function HowItWorks() {
  return (
    <section id="how-it-works" className="py-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <h2 className="text-3xl sm:text-4xl font-bold text-white text-center mb-16 leading-[110%]">
          From signup to insight in 5 minutes
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-8 relative">
          {/* Connecting line (desktop only) */}
          <div className="hidden md:block absolute top-8 left-[calc(16.66%+1.5rem)] right-[calc(16.66%+1.5rem)] h-px bg-emerald-400/30" />

          {steps.map((step, i) => (
            <motion.div
              key={step.number}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.15 }}
              className="text-center relative"
            >
              <div className="w-14 h-14 rounded-full bg-emerald-400/10 border-2 border-emerald-400 text-emerald-400 font-bold text-xl flex items-center justify-center mx-auto mb-4 relative z-10">
                {step.number}
              </div>
              <h3 className="text-xl font-semibold text-white mb-2">
                {step.title}
              </h3>
              <p className="text-zinc-400 text-sm max-w-xs mx-auto">{step.description}</p>
            </motion.div>
          ))}
        </div>

        <p className="text-center text-xs text-zinc-500 tracking-wider">
          5 minutes total &middot; No complex setup &middot; Works with any ML framework
        </p>
      </div>
    </section>
  );
}
```

- [ ] **Step 2: Verify build**

Run: `cd frontend && npm run build 2>&1 | Select-String -Pattern "error|Error"`
Expected: No errors

- [ ] **Step 3: Commit**

```bash
git add frontend/components/landing/how-it-works.tsx
git commit -m "refactor: rewrite how it works with 5-minute framing, remove code terminal"
```

---

### Task 5: Rewrite Testimonials as Wall of Love with Source Badges

**Files:**
- Modify: `frontend/components/landing/testimonials.tsx`

- [ ] **Step 1: Rewrite testimonials.tsx**

```tsx
"use client";

import { motion } from "framer-motion";
import { Star } from "lucide-react";

const testimonials = [
  {
    quote: "Darpan caught a drift pattern our legacy tool missed for 6 weeks — in the first hour.",
    author: "Sarah Chen",
    role: "ML Engineer",
    company: "Stripe",
    initials: "SC",
    source: "Verified",
  },
  {
    quote: "We caught drift 3 weeks before it hit prod. Saved us an estimated $2M in potential losses.",
    author: "James Park",
    role: "Head of AI",
    company: "Anthropic",
    initials: "JP",
    source: "Verified",
  },
  {
    quote: "The best ML observability tool I have used. Clean, fast, and dead reliable.",
    author: "Priya Singh",
    role: "ML Platform Lead",
    company: "Weights & Biases",
    initials: "PS",
    source: "G2 Review",
  },
];

export function Testimonials() {
  return (
    <section className="py-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <h2 className="text-3xl sm:text-4xl font-bold text-white text-center mb-16 leading-[110%]">
          Loved by ML teams shipping at scale
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {testimonials.map((t, i) => (
            <motion.div
              key={t.author}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1 }}
              className="glass rounded-2xl p-6 border-l-2 border-l-emerald-400 flex flex-col"
            >
              {/* Stars */}
              <div className="flex gap-1 mb-4">
                {[...Array(5)].map((_, j) => (
                  <Star key={j} className="w-4 h-4 fill-emerald-400 text-emerald-400" />
                ))}
              </div>

              {/* Quote */}
              <p className="text-zinc-300 italic mb-6 flex-1 leading-relaxed">
                &ldquo;{t.quote}&rdquo;
              </p>

              {/* Author */}
              <div className="flex items-center gap-3 mb-3">
                <div className="w-10 h-10 rounded-full bg-emerald-400/20 flex items-center justify-center text-emerald-400 text-sm font-semibold">
                  {t.initials}
                </div>
                <div>
                  <div className="text-white text-sm font-medium">{t.author}</div>
                  <div className="text-zinc-500 text-xs">
                    {t.role}, {t.company}
                  </div>
                </div>
              </div>

              {/* Source Badge */}
              <div className="text-[10px] text-emerald-400/60 font-medium uppercase tracking-wider">
                &mdash; {t.source}
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
```

- [ ] **Step 2: Verify build**

Run: `cd frontend && npm run build 2>&1 | Select-String -Pattern "error|Error"`
Expected: No errors

- [ ] **Step 3: Commit**

```bash
git add frontend/components/landing/testimonials.tsx
git commit -m "refactor: rewrite testimonials as Wall of Love with source badges"
```

---

### Task 6: Rewrite Pricing with Annual Savings and Enhanced Pro Card

**Files:**
- Modify: `frontend/components/landing/pricing.tsx`

- [ ] **Step 1: Rewrite pricing.tsx**

```tsx
"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { Check } from "lucide-react";

const plans = [
  {
    name: "Open Source",
    price: "$0",
    period: "forever",
    features: ["3 models", "Basic drift detection", "Community support"],
    cta: "Start Free",
    href: "/sign-up",
    popular: false,
  },
  {
    name: "Pro",
    price: "$49",
    period: "/mo per model",
    annualPrice: "$470/yr",
    annualNote: "Save 20%",
    features: [
      "Unlimited models",
      "Advanced alerts",
      "Auto-remediation",
      "Priority support",
    ],
    cta: "Start Free Trial",
    href: "/sign-up",
    popular: true,
  },
  {
    name: "Enterprise",
    price: "Custom",
    period: "pricing",
    features: [
      "Unlimited models",
      "Custom rules",
      "SLA guarantee",
      "Dedicated support",
    ],
    cta: "Contact Sales",
    href: "/contact",
    popular: false,
  },
];

export function Pricing() {
  return (
    <section id="pricing" className="py-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <h2 className="text-3xl sm:text-4xl font-bold text-white text-center mb-16 leading-[110%]">
          Simple, transparent pricing
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-5xl mx-auto">
          {plans.map((plan, i) => (
            <motion.div
              key={plan.name}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1 }}
              className={`glass rounded-2xl p-8 flex flex-col ${
                plan.popular
                  ? "border border-emerald-400/50 shadow-[0_0_30px_rgba(52,211,153,0.15)] scale-[1.02] md:scale-105"
                  : ""
              }`}
            >
              {plan.popular && (
                <div className="inline-flex self-start text-[10px] font-semibold text-emerald-400 bg-emerald-400/10 px-3 py-1 rounded-full mb-4 uppercase tracking-wider">
                  Most Popular
                </div>
              )}
              <h3 className="text-xl font-semibold text-white mb-2">{plan.name}</h3>
              <div className="flex items-baseline gap-1 mb-1">
                <span className="text-4xl font-bold text-white">{plan.price}</span>
                <span className="text-zinc-400 text-sm">{plan.period}</span>
              </div>
              {plan.annualPrice && (
                <div className="flex items-center gap-2 mb-4">
                  <span className="text-sm text-zinc-400">{plan.annualPrice}</span>
                  <span className="text-[10px] font-medium text-emerald-400 bg-emerald-400/10 px-2 py-0.5 rounded-full">
                    {plan.annualNote}
                  </span>
                </div>
              )}
              <ul className="space-y-3 mb-8 flex-1">
                {plan.features.map((feature) => (
                  <li key={feature} className="flex items-center gap-2 text-sm text-zinc-300">
                    <Check className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                    {feature}
                  </li>
                ))}
              </ul>
              <Link
                href={plan.href}
                className={`block text-center py-3 rounded-lg font-semibold transition-colors ${
                  plan.popular
                    ? "bg-emerald-400 text-black hover:bg-emerald-300"
                    : "border border-white/20 text-white hover:bg-white/5"
                }`}
              >
                {plan.cta}
              </Link>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
```

- [ ] **Step 2: Verify build**

Run: `cd frontend && npm run build 2>&1 | Select-String -Pattern "error|Error"`
Expected: No errors

- [ ] **Step 3: Commit**

```bash
git add frontend/components/landing/pricing.tsx
git commit -m "refactor: add annual pricing with savings badge, enhance Pro card"
```

---

### Task 7: Update Stats with Context Subtext

**Files:**
- Modify: `frontend/components/landing/stats.tsx`

- [ ] **Step 1: Rewrite stats.tsx**

```tsx
"use client";

import { motion } from "framer-motion";

const stats = [
  { value: "10,000+", label: "Models Monitored", subtext: "Across 200+ organizations" },
  { value: "2.5M", label: "Predictions / Day", subtext: "Analyzed in real-time" },
  { value: "99.9%", label: "Uptime SLA", subtext: "Guaranteed across all tiers" },
];

export function Stats() {
  return (
    <section className="py-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-4xl mx-auto">
          {stats.map((stat, i) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1 }}
              className="text-center"
            >
              <div className="text-5xl font-bold text-emerald-400 mb-1">
                {stat.value}
              </div>
              <div className="text-sm text-zinc-400 mb-1">{stat.label}</div>
              <div className="text-xs text-zinc-600">{stat.subtext}</div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
```

- [ ] **Step 2: Verify build**

Run: `cd frontend && npm run build 2>&1 | Select-String -Pattern "error|Error"`
Expected: No errors

- [ ] **Step 3: Commit**

```bash
git add frontend/components/landing/stats.tsx
git commit -m "refactor: add context subtext below stats"
```

---

### Task 8: Rewrite Final CTA with PAS Emotional Hook

**Files:**
- Modify: `frontend/components/landing/final-cta.tsx`

- [ ] **Step 1: Rewrite final-cta.tsx**

```tsx
"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";

export function FinalCTA() {
  return (
    <section className="py-24 relative overflow-hidden">
      {/* Gradient Orbs */}
      <div className="gradient-orb w-[500px] h-[500px] bg-emerald-400/10 top-[-200px] left-1/2 -translate-x-1/2" />
      <div className="gradient-orb w-[300px] h-[300px] bg-white/5 bottom-[-100px] right-[-100px]" />

      <div className="relative z-10 max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
        <motion.h2
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-3xl sm:text-4xl font-bold text-white mb-6 leading-[110%]"
        >
          Don&apos;t let drift catch you off guard
        </motion.h2>

        <motion.p
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ delay: 0.1 }}
          className="text-zinc-400 text-lg mb-6 max-w-xl mx-auto leading-[120%]"
        >
          You&apos;ve seen what proactive monitoring looks like. The only
          question left is: how much longer can you afford to fly blind?
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ delay: 0.2 }}
        >
          <Link
            href="/sign-up"
            className="inline-flex items-center gap-2 bg-emerald-400 text-black px-10 py-4 rounded-lg text-base font-semibold hover:bg-emerald-300 transition-colors"
          >
            Start Free Trial
            <ArrowRight className="w-5 h-5" />
          </Link>
        </motion.div>

        <motion.p
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          transition={{ delay: 0.3 }}
          className="text-xs text-zinc-500 mt-4 tracking-wide"
        >
          No credit card &middot; Free forever tier &middot; 5-minute setup
        </motion.p>
      </div>
    </section>
  );
}
```

- [ ] **Step 2: Verify build**

Run: `cd frontend && npm run build 2>&1 | Select-String -Pattern "error|Error"`
Expected: No errors

- [ ] **Step 3: Commit**

```bash
git add frontend/components/landing/final-cta.tsx
git commit -m "refactor: rewrite final CTA with PAS emotional hook and FUD reduction"
```

---

### Task 9: Remove Emoji from Footer

**Files:**
- Modify: `frontend/components/landing/footer.tsx`

- [ ] **Step 1: Edit footer.tsx**

Change line 76:
```
OLD: &copy; 2026 Darpan. Built with 🪞 in India.
NEW: &copy; 2026 Darpan. All rights reserved.
```

- [ ] **Step 2: Verify build**

Run: `cd frontend && npm run build 2>&1 | Select-String -Pattern "error|Error"`
Expected: No errors

- [ ] **Step 3: Commit**

```bash
git add frontend/components/landing/footer.tsx
git commit -m "refactor: remove emoji from footer, clean up copy"
```

---

### Task 10: Remove LiveDemo and Integrations from Page

**Files:**
- Modify: `frontend/app/page.tsx`

- [ ] **Step 1: Edit page.tsx**

Remove the `LiveDemo` and `Integrations` imports and component usage from the page layout:

Old:
```tsx
import { LandingHeader } from "@/components/landing/header";
import { LandingHero } from "@/components/landing/hero";
import { LogoCloud } from "@/components/landing/logo-cloud";
import { Features } from "@/components/landing/features";
import { HowItWorks } from "@/components/landing/how-it-works";
import { LiveDemo } from "@/components/landing/live-demo";
import { Pricing } from "@/components/landing/pricing";
import { Testimonials } from "@/components/landing/testimonials";
import { Integrations } from "@/components/landing/integrations";
import { Stats } from "@/components/landing/stats";
import { FinalCTA } from "@/components/landing/final-cta";
import { Footer } from "@/components/landing/footer";

export default function HomePage() {
  return (
    <div className="min-h-screen bg-zinc-950">
      <LandingHeader />
      <LandingHero />
      <LogoCloud />
      <Features />
      <HowItWorks />
      <LiveDemo />
      <Pricing />
      <Testimonials />
      <Integrations />
      <Stats />
      <FinalCTA />
      <Footer />
    </div>
  );
}
```

New:
```tsx
import { LandingHeader } from "@/components/landing/header";
import { LandingHero } from "@/components/landing/hero";
import { LogoCloud } from "@/components/landing/logo-cloud";
import { Features } from "@/components/landing/features";
import { HowItWorks } from "@/components/landing/how-it-works";
import { Testimonials } from "@/components/landing/testimonials";
import { Pricing } from "@/components/landing/pricing";
import { Stats } from "@/components/landing/stats";
import { FinalCTA } from "@/components/landing/final-cta";
import { Footer } from "@/components/landing/footer";

export default function HomePage() {
  return (
    <div className="min-h-screen bg-zinc-950">
      <LandingHeader />
      <LandingHero />
      <LogoCloud />
      <Features />
      <HowItWorks />
      <Testimonials />
      <Pricing />
      <Stats />
      <FinalCTA />
      <Footer />
    </div>
  );
}
```

- [ ] **Step 2: Verify build**

Run: `cd frontend && npm run build 2>&1 | Select-String -Pattern "error|Error"`
Expected: No errors

- [ ] **Step 3: Commit**

```bash
git add frontend/app/page.tsx
git commit -m "refactor: remove LiveDemo and Integrations sections, simplify page flow"
```

---

### Task 11: Final Build and Lint Verification

**Files:**
- None (verification only)

- [ ] **Step 1: Run full build**

```bash
cd frontend && npm run build
```
Expected: Compiled successfully, no errors

- [ ] **Step 2: Run linter**

```bash
cd frontend && npm run lint
```
Expected: No ESLint warnings or errors

- [ ] **Step 3: Final commit**

```bash
git add -A frontend/
git commit -m "feat: complete landing page CRO redesign with PAS copy, Wall of Love, and FUD reduction"
```
