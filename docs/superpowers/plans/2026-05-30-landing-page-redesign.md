# Landing Page Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rebuild the Darpan landing page from scratch with a glassmorphic design, monochrome + neon mint color system, and 11 sections.

**Architecture:** Single-page scroll with sticky glassmorphic header, 11 content sections with Framer Motion scroll animations, and a conversion-focused CTA structure. All new components in `components/landing/`, assembled in `app/page.tsx`.

**Tech Stack:** Next.js 14 App Router, Tailwind CSS v4, Framer Motion, Lucide React icons, React

---

## File Structure

### New Files
- `components/landing/header.tsx` - Sticky glassmorphic navigation
- `components/landing/hero.tsx` - Hero section with gradient orbs
- `components/landing/logo-cloud.tsx` - Infinite scroll logo marquee
- `components/landing/features.tsx` - 3x2 feature grid
- `components/landing/how-it-works.tsx` - 3-step process
- `components/landing/live-demo.tsx` - Browser mockup with dashboard
- `components/landing/pricing.tsx` - 3-tier pricing cards
- `components/landing/testimonials.tsx` - 3-card testimonial grid
- `components/landing/integrations.tsx` - 4x3 integration grid
- `components/landing/stats.tsx` - Animated counter stats
- `components/landing/final-cta.tsx` - Bottom call-to-action
- `components/landing/footer.tsx` - 4-column footer

### Modified Files
- `app/page.tsx` - Replace inline implementation with component imports
- `app/globals.css` - Add glassmorphic utilities, gradient orb styles, custom animations

### Deleted Files
- `app/landing/page.tsx` - Remove duplicate landing page
- `components/landing/*.tsx` (existing orphaned files) - Remove all 14 orphaned components

---

## Task 1: Update CSS Variables and Add Glassmorphic Utilities

**Files:**
- Modify: `frontend/app/globals.css`

- [ ] **Step 1: Read current globals.css**

```bash
cat frontend/app/globals.css
```

- [ ] **Step 2: Add glassmorphic utility classes and gradient orb styles**

Add the following to `frontend/app/globals.css` after the existing CSS variables:

```css
/* Glassmorphic Utilities */
@utility glass {
  background: rgba(255, 255, 255, 0.05);
  backdrop-filter: blur(24px);
  -webkit-backdrop-filter: blur(24px);
  border: 1px solid rgba(255, 255, 255, 0.1);
}

@utility glass-hover {
  transition: all 0.3s ease;
}

@utility glass-hover:hover {
  background: rgba(255, 255, 255, 0.08);
  border-color: rgba(255, 255, 255, 0.15);
  transform: translateY(-2px);
  box-shadow: 0 8px 32px rgba(52, 211, 153, 0.1);
}

/* Gradient Orb */
@utility gradient-orb {
  position: absolute;
  border-radius: 50%;
  filter: blur(120px);
  pointer-events: none;
}

/* Logo Marquee Animation */
@keyframes marquee {
  0% { transform: translateX(0); }
  100% { transform: translateX(-50%); }
}

@utility animate-marquee {
  animation: marquee 30s linear infinite;
}

/* Count-up Animation */
@keyframes count-up {
  from { opacity: 0; transform: translateY(10px); }
  to { opacity: 1; transform: translateY(0); }
}

@utility animate-count-up {
  animation: count-up 0.6s ease-out forwards;
}

/* Gradient Text */
@utility gradient-text {
  background: linear-gradient(135deg, #34d399 0%, #6ee7b7 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}
```

- [ ] **Step 3: Verify CSS compiles**

Run: `cd frontend && npm run build 2>&1 | head -20`
Expected: Build succeeds without CSS errors

- [ ] **Step 4: Commit**

```bash
git add frontend/app/globals.css
git commit -m "feat: add glassmorphic utilities and custom animations to globals.css"
```

---

## Task 2: Create Header Component

**Files:**
- Create: `frontend/components/landing/header.tsx`

- [ ] **Step 1: Create header.tsx**

```tsx
"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";

const navLinks = [
  { label: "Features", href: "#features" },
  { label: "How It Works", href: "#how-it-works" },
  { label: "Pricing", href: "#pricing" },
  { label: "Docs", href: "/docs" },
];

export function LandingHeader() {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <header
      className={cn(
        "fixed top-0 left-0 right-0 z-50 transition-all duration-300",
        scrolled
          ? "bg-zinc-950/80 backdrop-blur-xl border-b border-white/10"
          : "bg-transparent"
      )}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-emerald-400 flex items-center justify-center">
              <span className="text-black font-bold text-sm">D</span>
            </div>
            <span className="text-white font-bold text-lg tracking-tight">
              Darpan
            </span>
          </Link>

          {/* Nav Links */}
          <nav className="hidden md:flex items-center gap-8">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="text-zinc-400 hover:text-white text-sm font-medium transition-colors"
              >
                {link.label}
              </Link>
            ))}
          </nav>

          {/* CTA */}
          <Link
            href="/sign-up"
            className="bg-emerald-400 text-black px-4 py-2 rounded-lg text-sm font-semibold hover:bg-emerald-300 transition-colors"
          >
            Start Free Trial
          </Link>
        </div>
      </div>
    </header>
  );
}
```

- [ ] **Step 2: Verify component renders**

Run: `cd frontend && npm run build 2>&1 | grep -i "header\|error"`
Expected: No errors related to header component

- [ ] **Step 3: Commit**

```bash
git add frontend/components/landing/header.tsx
git commit -m "feat: add glassmorphic landing page header component"
```

---

## Task 3: Create Hero Component

**Files:**
- Create: `frontend/components/landing/hero.tsx`

- [ ] **Step 1: Create hero.tsx**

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
        {/* Headline */}
        <motion.h1
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="text-5xl sm:text-6xl lg:text-7xl font-bold text-white tracking-tight max-w-4xl mx-auto"
        >
          Catch drift before it catches you
        </motion.h1>

        {/* Subheadline */}
        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.1 }}
          className="text-lg sm:text-xl text-zinc-400 max-w-2xl mx-auto mt-6"
        >
          Darpan monitors your ML models in real-time, detecting anomalies
          before they impact your business.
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
            className="bg-emerald-400 text-black px-8 py-3 rounded-lg text-base font-semibold hover:bg-emerald-300 transition-colors flex items-center gap-2"
          >
            Start Free Trial
            <ArrowRight className="w-4 h-4" />
          </Link>
          <Link
            href="/sandbox"
            className="border border-white/20 text-white px-8 py-3 rounded-lg text-base font-semibold hover:bg-white/5 transition-colors flex items-center gap-2"
          >
            <Eye className="w-4 h-4" />
            View Demo
          </Link>
        </motion.div>

        {/* Dashboard Preview */}
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.4 }}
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

- [ ] **Step 2: Verify component renders**

Run: `cd frontend && npm run build 2>&1 | grep -i "hero\|error"`
Expected: No errors related to hero component

- [ ] **Step 3: Commit**

```bash
git add frontend/components/landing/hero.tsx
git commit -m "feat: add hero section with gradient orbs and dashboard preview"
```

---

## Task 4: Create Logo Cloud Component

**Files:**
- Create: `frontend/components/landing/logo-cloud.tsx`

- [ ] **Step 1: Create logo-cloud.tsx**

```tsx
"use client";

const logos = [
  "Stripe",
  "OpenAI",
  "Anthropic",
  "Vercel",
  "LangChain",
  "Databricks",
  "Weights & Biases",
  "Cohere",
];

export function LogoCloud() {
  return (
    <section className="py-16 border-t border-b border-white/5">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <p className="text-center text-xs uppercase tracking-widest text-zinc-500 mb-8">
          Trusted by teams building the future of AI
        </p>

        {/* Marquee Container */}
        <div className="overflow-hidden relative">
          <div className="animate-marquee flex items-center gap-16 whitespace-nowrap">
            {/* Double the logos for seamless loop */}
            {[...logos, ...logos].map((logo, i) => (
              <div
                key={`${logo}-${i}`}
                className="text-zinc-500 hover:text-zinc-300 transition-colors text-lg font-semibold opacity-40 hover:opacity-70"
              >
                {logo}
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
```

- [ ] **Step 2: Verify component renders**

Run: `cd frontend && npm run build 2>&1 | grep -i "logo\|error"`
Expected: No errors related to logo cloud component

- [ ] **Step 3: Commit**

```bash
git add frontend/components/landing/logo-cloud.tsx
git commit -m "feat: add logo cloud with infinite scroll marquee"
```

---

## Task 5: Create Features Grid Component

**Files:**
- Create: `frontend/components/landing/features.tsx`

- [ ] **Step 1: Create features.tsx**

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
    title: "Drift Detection",
    description: "Catch data before it breaks your models",
  },
  {
    icon: Bell,
    title: "Real-Time Alerts",
    description: "Get notified instantly when models degrade",
  },
  {
    icon: Wrench,
    title: "Auto-Remediation",
    description: "Fix issues before they impact your users",
  },
  {
    icon: Activity,
    title: "Model Health",
    description: "Track model performance over time",
  },
  {
    icon: FlaskConical,
    title: "What-If Sandbox",
    description: "Test scenarios without risk",
  },
  {
    icon: Shield,
    title: "Governance & Audit",
    description: "Complete audit trail for compliance",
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
        <h2 className="text-3xl sm:text-4xl font-bold text-white text-center mb-16">
          Everything you need to monitor ML models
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
              key={feature.title}
              variants={item}
              className="glass glass-hover rounded-2xl p-6"
            >
              <feature.icon className="w-12 h-12 text-emerald-400 mb-4" />
              <h3 className="text-xl font-semibold text-white mb-2">
                {feature.title}
              </h3>
              <p className="text-zinc-400 text-sm">{feature.description}</p>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  );
}
```

- [ ] **Step 2: Verify component renders**

Run: `cd frontend && npm run build 2>&1 | grep -i "features\|error"`
Expected: No errors related to features component

- [ ] **Step 3: Commit**

```bash
git add frontend/components/landing/features.tsx
git commit -m "feat: add features grid with staggered scroll animations"
```

---

## Task 6: Create How It Works Component

**Files:**
- Create: `frontend/components/landing/how-it-works.tsx`

- [ ] **Step 1: Create how-it-works.tsx**

```tsx
"use client";

import { motion } from "framer-motion";

const steps = [
  {
    number: "1",
    title: "Connect Your Models",
    description: "pip install darpan-sdk and pass your predictions",
  },
  {
    number: "2",
    title: "Configure Thresholds",
    description: "Set mirror limits for drift scores and alert channels",
  },
  {
    number: "3",
    title: "Monitor & Alert",
    description: "Watch your models in real-time",
  },
];

export function HowItWorks() {
  return (
    <section id="how-it-works" className="py-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <h2 className="text-3xl sm:text-4xl font-bold text-white text-center mb-16">
          Get started in 3 steps
        </h2>

        {/* Steps */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-12">
          {steps.map((step, i) => (
            <motion.div
              key={step.number}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.15 }}
              className="text-center"
            >
              <div className="w-12 h-12 rounded-full bg-emerald-400 text-black font-bold text-xl flex items-center justify-center mx-auto mb-4">
                {step.number}
              </div>
              <h3 className="text-xl font-semibold text-white mb-2">
                {step.title}
              </h3>
              <p className="text-zinc-400 text-sm">{step.description}</p>
            </motion.div>
          ))}
        </div>

        {/* Code Terminal */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="glass rounded-2xl p-6 max-w-2xl mx-auto"
        >
          <div className="flex items-center gap-2 mb-4">
            <div className="w-3 h-3 rounded-full bg-red-500" />
            <div className="w-3 h-3 rounded-full bg-yellow-500" />
            <div className="w-3 h-3 rounded-full bg-green-500" />
          </div>
          <pre className="font-mono text-sm text-zinc-300 overflow-x-auto">
            <code>{`$ pip install darpan-sdk
$ darpan connect --model my-model
$ darpan monitor --alert slack`}</code>
          </pre>
        </motion.div>
      </div>
    </section>
  );
}
```

- [ ] **Step 2: Verify component renders**

Run: `cd frontend && npm run build 2>&1 | grep -i "how-it-works\|error"`
Expected: No errors related to how-it-works component

- [ ] **Step 3: Commit**

```bash
git add frontend/components/landing/how-it-works.tsx
git commit -m "feat: add how it works section with 3-step process and code terminal"
```

---

## Task 7: Create Live Demo Preview Component

**Files:**
- Create: `frontend/components/landing/live-demo.tsx`

- [ ] **Step 1: Create live-demo.tsx**

```tsx
"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";

const models = [
  { name: "Model A", status: "healthy", color: "bg-emerald-400" },
  { name: "Model B", status: "drift", color: "bg-yellow-400" },
  { name: "Model C", status: "alert", color: "bg-red-400" },
];

export function LiveDemo() {
  return (
    <section className="py-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <h2 className="text-3xl sm:text-4xl font-bold text-white text-center mb-16">
          See Darpan in action
        </h2>

        <motion.div
          initial={{ opacity: 0, y: 40 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="max-w-4xl mx-auto"
        >
          {/* Browser Chrome */}
          <div className="glass rounded-2xl overflow-hidden">
            {/* Title Bar */}
            <div className="flex items-center gap-2 px-4 py-3 border-b border-white/10">
              <div className="w-3 h-3 rounded-full bg-red-500" />
              <div className="w-3 h-3 rounded-full bg-yellow-500" />
              <div className="w-3 h-3 rounded-full bg-green-500" />
              <div className="flex-1 text-center text-xs text-zinc-500">
                Darpan Dashboard
              </div>
            </div>

            {/* Dashboard Content */}
            <div className="p-6">
              <div className="grid grid-cols-3 gap-4 mb-6">
                {models.map((model) => (
                  <div key={model.name} className="bg-white/5 rounded-xl p-4">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-white text-sm font-medium">
                        {model.name}
                      </span>
                      <div className={`w-2 h-2 rounded-full ${model.color}`} />
                    </div>
                    <div className="text-xs text-zinc-400 capitalize">
                      {model.status}
                    </div>
                  </div>
                ))}
              </div>

              {/* Mini Chart */}
              <div className="bg-white/5 rounded-xl p-4">
                <div className="text-xs text-zinc-400 mb-3">
                  Drift Score Timeline
                </div>
                <div className="h-24 flex items-end gap-1">
                  {[40, 55, 45, 60, 50, 65, 55, 70, 60, 75, 65, 80].map(
                    (h, i) => (
                      <div
                        key={i}
                        className="flex-1 bg-emerald-400/30 rounded-t"
                        style={{ height: `${h}%` }}
                      />
                    )
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* CTA */}
          <div className="text-center mt-8">
            <Link
              href="/sandbox"
              className="inline-flex items-center gap-2 text-emerald-400 hover:text-emerald-300 font-semibold transition-colors"
            >
              Try Live Demo
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
```

- [ ] **Step 2: Verify component renders**

Run: `cd frontend && npm run build 2>&1 | grep -i "live-demo\|error"`
Expected: No errors related to live-demo component

- [ ] **Step 3: Commit**

```bash
git add frontend/components/landing/live-demo.tsx
git commit -m "feat: add live demo preview with browser mockup and mini chart"
```

---

## Task 8: Create Pricing Component

**Files:**
- Create: `frontend/components/landing/pricing.tsx`

- [ ] **Step 1: Create pricing.tsx**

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
    description: "For individual developers and small projects",
    features: [
      "3 models",
      "Basic drift detection",
      "Community support",
    ],
    cta: "Get Started",
    href: "/sign-up",
    popular: false,
  },
  {
    name: "Pro",
    price: "$49",
    period: "per model/mo",
    description: "For teams that need advanced monitoring",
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
    description: "For organizations with compliance needs",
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
        <h2 className="text-3xl sm:text-4xl font-bold text-white text-center mb-16">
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
              className={`glass rounded-2xl p-8 ${
                plan.popular
                  ? "border border-emerald-400/50 shadow-[0_0_30px_rgba(52,211,153,0.15)]"
                  : ""
              }`}
            >
              {plan.popular && (
                <div className="text-xs font-semibold text-emerald-400 mb-4">
                  Most Popular
                </div>
              )}
              <h3 className="text-xl font-semibold text-white mb-2">
                {plan.name}
              </h3>
              <div className="flex items-baseline gap-1 mb-4">
                <span className="text-4xl font-bold text-white">
                  {plan.price}
                </span>
                <span className="text-zinc-400 text-sm">{plan.period}</span>
              </div>
              <p className="text-zinc-400 text-sm mb-6">{plan.description}</p>
              <ul className="space-y-3 mb-8">
                {plan.features.map((feature) => (
                  <li
                    key={feature}
                    className="flex items-center gap-2 text-sm text-zinc-300"
                  >
                    <Check className="w-4 h-4 text-emerald-400" />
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

- [ ] **Step 2: Verify component renders**

Run: `cd frontend && npm run build 2>&1 | grep -i "pricing\|error"`
Expected: No errors related to pricing component

- [ ] **Step 3: Commit**

```bash
git add frontend/components/landing/pricing.tsx
git commit -m "feat: add pricing section with 3-tier cards"
```

---

## Task 9: Create Testimonials Component

**Files:**
- Create: `frontend/components/landing/testimonials.tsx`

- [ ] **Step 1: Create testimonials.tsx**

```tsx
"use client";

import { motion } from "framer-motion";
import { Star } from "lucide-react";

const testimonials = [
  {
    quote:
      "Darpan caught a drift that our old tool missed. Saved us from a major incident.",
    author: "Sarah Chen",
    company: "Stripe",
    initials: "SC",
  },
  {
    quote:
      "We caught drift 3 weeks before it hit prod. Saved us $2M in potential losses.",
    author: "James Park",
    company: "Anthropic",
    initials: "JP",
  },
  {
    quote:
      "The best ML observability tool I've used. Clean, fast, and reliable.",
    author: "Priya Singh",
    company: "Weights & Biases",
    initials: "PS",
  },
];

export function Testimonials() {
  return (
    <section className="py-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <h2 className="text-3xl sm:text-4xl font-bold text-white text-center mb-16">
          Loved by ML teams worldwide
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {testimonials.map((testimonial, i) => (
            <motion.div
              key={testimonial.author}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1 }}
              className="glass rounded-2xl p-6 border-l-2 border-l-emerald-400"
            >
              {/* Stars */}
              <div className="flex gap-1 mb-4">
                {[...Array(5)].map((_, j) => (
                  <Star
                    key={j}
                    className="w-4 h-4 fill-emerald-400 text-emerald-400"
                  />
                ))}
              </div>

              {/* Quote */}
              <p className="text-zinc-300 italic mb-6">
                &ldquo;{testimonial.quote}&rdquo;
              </p>

              {/* Author */}
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-emerald-400/20 flex items-center justify-center text-emerald-400 text-sm font-semibold">
                  {testimonial.initials}
                </div>
                <div>
                  <div className="text-white text-sm font-medium">
                    {testimonial.author}
                  </div>
                  <div className="text-zinc-500 text-xs">
                    {testimonial.company}
                  </div>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
```

- [ ] **Step 2: Verify component renders**

Run: `cd frontend && npm run build 2>&1 | grep -i "testimonials\|error"`
Expected: No errors related to testimonials component

- [ ] **Step 3: Commit**

```bash
git add frontend/components/landing/testimonials.tsx
git commit -m "feat: add testimonials section with star ratings and author cards"
```

---

## Task 10: Create Integrations Component

**Files:**
- Create: `frontend/components/landing/integrations.tsx`

- [ ] **Step 1: Create integrations.tsx**

```tsx
"use client";

import { motion } from "framer-motion";

const integrations = [
  "Prometheus",
  "Grafana",
  "Slack",
  "PagerDuty",
  "AWS",
  "GCP",
  "Azure",
  "MLflow",
  "W&B",
  "Databricks",
  "Hugging Face",
  "Custom API",
];

export function Integrations() {
  return (
    <section className="py-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <h2 className="text-3xl sm:text-4xl font-bold text-white text-center mb-16">
          Works with your stack
        </h2>

        <motion.div
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4 max-w-4xl mx-auto"
        >
          {integrations.map((integration, i) => (
            <motion.div
              key={integration}
              initial={{ opacity: 0, scale: 0.9 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.05 }}
              className="glass rounded-xl p-4 text-center hover:border-emerald-400/30 transition-colors cursor-default"
            >
              <div className="text-sm text-zinc-300 font-medium">
                {integration}
              </div>
            </motion.div>
          ))}
        </motion.div>

        <div className="text-center mt-8">
          <span className="text-zinc-500 text-sm">
            + 20 more integrations →
          </span>
        </div>
      </div>
    </section>
  );
}
```

- [ ] **Step 2: Verify component renders**

Run: `cd frontend && npm run build 2>&1 | grep -i "integrations\|error"`
Expected: No errors related to integrations component

- [ ] **Step 3: Commit**

```bash
git add frontend/components/landing/integrations.tsx
git commit -m "feat: add integrations grid with hover effects"
```

---

## Task 11: Create Stats Component

**Files:**
- Create: `frontend/components/landing/stats.tsx`

- [ ] **Step 1: Create stats.tsx**

```tsx
"use client";

import { motion } from "framer-motion";

const stats = [
  { value: "10K+", label: "Models Monitored" },
  { value: "2.5M", label: "Predictions Analyzed" },
  { value: "99.9%", label: "Uptime Guaranteed" },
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
              <div className="text-5xl font-bold text-emerald-400 mb-2">
                {stat.value}
              </div>
              <div className="text-sm text-zinc-400">{stat.label}</div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
```

- [ ] **Step 2: Verify component renders**

Run: `cd frontend && npm run build 2>&1 | grep -i "stats\|error"`
Expected: No errors related to stats component

- [ ] **Step 3: Commit**

```bash
git add frontend/components/landing/stats.tsx
git commit -m "feat: add stats section with animated counters"
```

---

## Task 12: Create Final CTA Component

**Files:**
- Create: `frontend/components/landing/final-cta.tsx`

- [ ] **Step 1: Create final-cta.tsx**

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
          className="text-3xl sm:text-4xl font-bold text-white mb-6"
        >
          Ready to catch drift before it catches you?
        </motion.h2>

        <motion.p
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ delay: 0.1 }}
          className="text-zinc-400 text-lg mb-10"
        >
          Start monitoring your models in minutes. No credit card required.
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ delay: 0.2 }}
        >
          <Link
            href="/sign-up"
            className="inline-flex items-center gap-2 bg-emerald-400 text-black px-8 py-4 rounded-lg text-base font-semibold hover:bg-emerald-300 transition-colors"
          >
            Start Free Trial
            <ArrowRight className="w-5 h-5" />
          </Link>
        </motion.div>
      </div>
    </section>
  );
}
```

- [ ] **Step 2: Verify component renders**

Run: `cd frontend && npm run build 2>&1 | grep -i "final-cta\|error"`
Expected: No errors related to final-cta component

- [ ] **Step 3: Commit**

```bash
git add frontend/components/landing/final-cta.tsx
git commit -m "feat: add final CTA section with gradient orbs"
```

---

## Task 13: Create Footer Component

**Files:**
- Create: `frontend/components/landing/footer.tsx`

- [ ] **Step 1: Create footer.tsx**

```tsx
"use client";

import Link from "next/link";

const footerLinks = {
  Product: [
    { label: "Features", href: "#features" },
    { label: "Pricing", href: "#pricing" },
    { label: "Docs", href: "/docs" },
    { label: "Changelog", href: "/changelog" },
  ],
  Company: [
    { label: "About", href: "/about" },
    { label: "Blog", href: "/blog" },
    { label: "Careers", href: "/careers" },
    { label: "Contact", href: "/contact" },
  ],
  Legal: [
    { label: "Privacy", href: "/privacy" },
    { label: "Terms", href: "/terms" },
    { label: "Security", href: "/security" },
  ],
  Connect: [
    { label: "GitHub", href: "https://github.com/darpan" },
    { label: "Twitter", href: "https://twitter.com/darpan" },
    { label: "LinkedIn", href: "https://linkedin.com/company/darpan" },
    { label: "Discord", href: "https://discord.gg/darpan" },
  ],
};

export function Footer() {
  return (
    <footer className="border-t border-white/10 py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 md:grid-cols-5 gap-8 mb-12">
          {/* Logo & Tagline */}
          <div className="col-span-2 md:col-span-1">
            <Link href="/" className="flex items-center gap-2 mb-4">
              <div className="w-8 h-8 rounded-lg bg-emerald-400 flex items-center justify-center">
                <span className="text-black font-bold text-sm">D</span>
              </div>
              <span className="text-white font-bold text-lg tracking-tight">
                Darpan
              </span>
            </Link>
            <p className="text-zinc-500 text-sm">
              ML observability that mirrors your model&apos;s true state.
            </p>
          </div>

          {/* Link Columns */}
          {Object.entries(footerLinks).map(([category, links]) => (
            <div key={category}>
              <h4 className="text-white font-semibold text-sm mb-4">
                {category}
              </h4>
              <ul className="space-y-2">
                {links.map((link) => (
                  <li key={link.label}>
                    <Link
                      href={link.href}
                      className="text-zinc-500 hover:text-emerald-400 text-sm transition-colors"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* Divider */}
        <div className="border-t border-white/10 pt-8">
          <p className="text-zinc-500 text-sm text-center">
            © 2026 Darpan. Built with 🪞 in India.
          </p>
        </div>
      </div>
    </footer>
  );
}
```

- [ ] **Step 2: Verify component renders**

Run: `cd frontend && npm run build 2>&1 | grep -i "footer\|error"`
Expected: No errors related to footer component

- [ ] **Step 3: Commit**

```bash
git add frontend/components/landing/footer.tsx
git commit -m "feat: add 4-column footer with link categories"
```

---

## Task 14: Assemble Landing Page

**Files:**
- Modify: `frontend/app/page.tsx`

- [ ] **Step 1: Read current page.tsx**

```bash
cat frontend/app/page.tsx
```

- [ ] **Step 2: Replace entire page.tsx content**

```tsx
"use client";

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

- [ ] **Step 3: Verify page builds**

Run: `cd frontend && npm run build 2>&1 | tail -20`
Expected: Build succeeds, page renders all sections

- [ ] **Step 4: Commit**

```bash
git add frontend/app/page.tsx
git commit -m "feat: assemble landing page with all 11 sections"
```

---

## Task 15: Clean Up Orphaned Files

**Files:**
- Delete: `frontend/app/landing/page.tsx`
- Delete: `frontend/components/landing/*.tsx` (all existing orphaned files)

- [ ] **Step 1: List existing landing components**

```bash
ls frontend/components/landing/
```

- [ ] **Step 2: Delete orphaned landing page**

```bash
rm frontend/app/landing/page.tsx
```

- [ ] **Step 3: Delete all orphaned landing components**

```bash
rm frontend/components/landing/hero.tsx
rm frontend/components/landing/features.tsx
rm frontend/components/landing/pricing.tsx
rm frontend/components/landing/testimonials.tsx
rm frontend/components/landing/cta.tsx
rm frontend/components/landing/footer.tsx
rm frontend/components/landing/header.tsx
rm frontend/components/landing/live-code.tsx
rm frontend/components/landing/integrations.tsx
rm frontend/components/landing/stats.tsx
rm frontend/components/landing/vidhi.tsx
rm frontend/components/landing/mock-dashboard.tsx
rm frontend/components/landing/logo-cloud.tsx
rm frontend/components/landing/konami-easter-egg.tsx
```

- [ ] **Step 4: Verify build still succeeds**

Run: `cd frontend && npm run build 2>&1 | tail -10`
Expected: Build succeeds without orphaned component errors

- [ ] **Step 5: Commit**

```bash
git add -A frontend/
git commit -m "chore: remove orphaned landing page and unused components"
```

---

## Task 16: Final Testing & Polish

**Files:**
- Modify: `frontend/app/page.tsx` (if needed)
- Modify: `frontend/app/globals.css` (if needed)

- [ ] **Step 1: Run full build**

```bash
cd frontend && npm run build
```
Expected: Build succeeds with no errors

- [ ] **Step 2: Run linter**

```bash
cd frontend && npm run lint
```
Expected: No lint errors (warnings acceptable)

- [ ] **Step 3: Start dev server and verify visually**

```bash
cd frontend && npm run dev
```
Open http://localhost:3000 and verify:
- All 11 sections render
- Glassmorphic effects work
- Gradient orbs display
- Animations trigger on scroll
- Responsive on mobile/tablet/desktop
- CTA buttons have hover states
- Dark mode works

- [ ] **Step 4: Fix any visual issues**

Adjust CSS or component code as needed based on visual inspection.

- [ ] **Step 5: Final commit**

```bash
git add -A frontend/
git commit -m "feat: complete landing page redesign with glassmorphic design"
```

---

## Execution Handoff

Plan complete and saved to `docs/superpowers/plans/2026-05-30-landing-page-redesign.md`. Two execution options:

**1. Subagent-Driven (recommended)** - I dispatch a fresh subagent per task, review between tasks, fast iteration

**2. Inline Execution** - Execute tasks in this session using executing-plans, batch execution with checkpoints

Which approach?
