# Landing Page & Positioning

The Darpan landing page sells the premium vision instantly. Here's the design specification.

## Hero Section Design

```
┌──────────────────────────────────────────────────────────────────────┐
│                                                                      │
│   ┌──────────────────────────────┐     ┌──────────────────────────┐  │
│   │   Interactive Terminal      │     │   Glassmorphic Card      │  │
│   │                              │     │                          │  │
│   │   > import darpan           │     │   ┌────────────────────┐  │  │
│   │   > darpan.init()           │     │   │   LIVE METRICS    │  │  │
│   │                              │     │   │                  │  │  │
│   │   Model: fraud-detector     │     │   │  Drift: 0.02 ✓   │  │  │
│   │   Status: monitoring        │     │   │  Latency: 45ms  │  │  │
│   │   Latency: 12ms            │     │   │  Status: HEALTHY │  │  │
│   │   Reflections: 1.2M       │     │   │                  │  │  │
│   │                              │     │   └────────────────────┘  │  │
│   │   [ ████████░░ ] 80%       │     │                          │  │
│   └──────────────────────────────┘     └──────────────────────────┘  │
│                                                                      │
│   "Don't just monitor your models. Understand them."                 │
│                                                                      │
│   [Get Started]  [View Documentation]                               │
│                                                                      │
└──────────────────────────────────────────────────────────────────────┘
```

## Landing Page Specification

### Design Principles

1. **No stock photos** - Use real UI, real code
2. **Dark mode exclusively** - Deep blacks, Obsidian theme
3. **Minimalist** - Every element communicates information
4. **Animated** - Real-time data flows, not static images

### Color Palette

```css
/* Landing page specific */
:root {
  /* Background */
  --bg-primary: #050505;
  --bg-secondary: #0a0a0a;
  --bg-card: rgba(20, 20, 20, 0.6);
  
  /* Accents (use sparingly) */
  --accent-primary: #00f0ff;  /* Cyan - only for primary actions */
  --accent-alert: #ff00aa;    /* Magenta - only when alerting */
  --accent-success: #00ff88;  /* Lime - success states */
  
  /* Text */
  --text-primary: #ffffff;
  --text-secondary: #888888;
  --text-muted: #444444;
}
```

### Components

#### 1. Animated Terminal (Left Side)

```tsx
// components/Terminal.tsx

export function AnimatedTerminal() {
  const lines = [
    { text: '> pip install darpan-sdk', delay: 0 },
    { text: 'Installing darpan-sdk...', delay: 500 },
    { text: '✓ Installed', delay: 1200 },
    { text: '> import darpan', delay: 1500 },
    { text: '> darpan.init(api_key="...")', delay: 2000 },
    { text: '✓ Monitoring started', delay: 2500 },
    { text: '', delay: 2800 },
    { text: 'Model: fraud-detector', delay: 3000 },
    { text: 'Status: healthy', delay: 3200 },
    { text: 'Latency: 12ms', delay: 3400 },
    { text: 'Reflections: 1,247,892', delay: 3600 },
  ];

  return (
    <div className="bg-black rounded-lg border border-obsidian-700 p-6 font-mono text-sm">
      {lines.map((line, i) => (
        <motion.p
          key={i}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: line.delay / 1000 }}
          className={line.text.startsWith('>') ? 'text-cyan-400' : 'text-gray-300'}
        >
          {line.text}
        </motion.p>
      ))}
    </div>
  );
}
```

#### 2. Live Metrics Card (Right Side)

```tsx
// components/LiveMetricsCard.tsx

export function LiveMetricsCard() {
  return (
    <div className="glass-card p-6 rounded-xl backdrop-blur-xl bg-white/5 border border-white/10">
      <h3 className="text-sm uppercase tracking-wider text-gray-400 mb-4">
        Live Metrics
      </h3>
      
      <div className="space-y-4">
        <MetricRow 
          label="Drift Score" 
          value="0.02" 
          status="healthy" 
        />
        <MetricRow 
          label="Latency (p99)" 
          value="45ms" 
          status="healthy" 
        />
        <MetricRow 
          label="Predictions/min" 
          value="12,847" 
          status="healthy" 
        />
        <MetricRow 
          label="Active Alerts" 
          value="0" 
          status="healthy" 
        />
      </div>
      
      {/* Animated status indicator */}
      <div className="mt-6 flex items-center gap-2">
        <span className="relative flex h-3 w-3">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-lime-400 opacity-75"></span>
          <span className="relative inline-flex rounded-full h-3 w-3 bg-lime-500"></span>
        </span>
        <span className="text-lime text-sm">All Systems Healthy</span>
      </div>
    </div>
  );
}
```

### Tagline Evolution

| Version | Tagline | Notes |
|---------|---------|-------|
| Basic | "ML Model Monitoring" | Too generic |
| Better | "Premium ML Observability" | Better, but passive |
| **Best** | "Don't just monitor your models. Understand them." | Action-oriented |
| Alternative | "High-fidelity observability for production AI." | Professional |
| Alternative | "The Mirror for Your AI" | Brand-aligned |

### Page Sections

#### 1. Hero (Above)
- Animated terminal + live card
- Primary tagline
- CTA buttons

#### 2. Problem/Solution

```tsx
// Section: "Why Darpan?"
const problems = [
  {
    competitor: "Arize AI",
    problem: "Shows charts. Says 'model is broken'.",
    darpan: "Says 'income feature drifted 40%, retrain here'"
  },
  {
    competitor: "Fiddler",
    problem: "Static dashboards. No action.",
    darpan: "Auto-triggers GitHub Actions"
  },
  {
    competitor: "Datadog",
    problem: "Generic monitoring. No ML context.",
    darpan: "LLM quality metrics, multi-agent monitoring"
  }
];
```

#### 3. Features (3-Column)

```tsx
const features = [
  {
    icon: Brain,
    title: "Agentic RCA",
    description: "LLM-powered root cause analysis in plain English"
  },
  {
    icon: Zap,
    title: "Zero-Latency",
    description: "Kafka buffering ensures your model never waits"
  },
  {
    icon: Shield,
    title: "Edge PII Scrubbing",
    description: "SOC2 compliant - data never leaves your infrastructure"
  }
];
```

#### 4. Code Example

```python
# The entire observability stack in 3 lines
import darpan

darpan.init(api_key="dk_live_xxx")

# Everything else is automatic
# - Drift detection
# - LLM quality metrics
# - PII scrubbing
# - Auto-remediation
```

#### 5. Testimonials (Social Proof)

```
┌────────────────────────────────────────────────────────┐
│  "We reduced MTTR from 4 hours to 15 minutes"        │
│  — Senior ML Engineer, Fintech Unicorn                │
│                                                        │
│  "Finally, an observability tool that acts"           │
│  — CTO, AI Startup (YC W24)                           │
└────────────────────────────────────────────────────────┘
```

#### 6. Pricing Preview

| Tier | Price | Features |
|------|-------|----------|
| **Developer** | Free | 1 model, 10K predictions/day |
| **Startup** | $99/mo | 10 models, 100K predictions/day |
| **Scale** | $499/mo | Unlimited models, auto-remediation |
| **Enterprise** | Custom | SSO, dedicated support, on-prem |

#### 7. Footer

- Documentation link
- GitHub repo
- Discord community
- Twitter/X

### Mobile Responsiveness

```css
/* Breakpoints */
.hero-grid {
  grid-template-columns: 1fr;
}

@media (min-width: 768px) {
  .hero-grid {
    grid-template-columns: 1fr 1fr;
  }
}

@media (min-width: 1024px) {
  .hero-grid {
    grid-template-columns: 1.2fr 0.8fr;
  }
}
```

### Performance Requirements

| Metric | Target |
|--------|--------|
| First Contentful Paint | < 1.5s |
| Largest Contentful Paint | < 2.5s |
| Time to Interactive | < 3s |
| Bundle size | < 200KB |

### Analytics & Tracking

```javascript
// Track key events
analytics.track('hero_cta_click', { location: 'hero' });
analytics.track('demo_request', { source: 'landing' });
analytics.track('docs_visit', { section: 'sdk' });
```

## SEO & Content Strategy

### Keywords

| Priority | Keywords |
|----------|----------|
| Primary | "ML observability", "model monitoring", "drift detection" |
| Secondary | "LLM monitoring", "AI monitoring", "MLOps tools" |
| Long-tail | "drift detection for production ML", "LLM quality metrics" |

### Blog Content Ideas

1. "How We Built Agentic RCA with GPT-4"
2. "Why We Moved from PostgreSQL to ClickHouse"
3. "The Case for Edge PII Scrubbing"
4. "Building a Zero-Config SDK with Monkey Patching"

## Implementation Checklist

- [ ] Hero section with animated terminal
- [ ] Live metrics card with real data
- [ ] Problem/Solution comparison table
- [ ] 3-column feature section
- [ ] Code example (3 lines)
- [ ] Social proof/testimonials
- [ ] Pricing preview
- [ ] Footer with links
- [ ] Mobile responsive
- [ ] SEO meta tags
- [ ] Analytics tracking
- [ ] Dark mode (default)