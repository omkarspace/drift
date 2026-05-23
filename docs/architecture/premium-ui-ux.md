# Premium UI/UX Design

Darpan's "Face" is the premium user interface that sets it apart from generic monitoring tools.

## Design Philosophy

### Obsidian Aesthetic

A high-contrast, minimalist glassmorphism theme using deep blacks and neon accent colors.

```css
/* Obsidian Theme */
:root {
  --bg-primary: #0a0a0a;
  --bg-secondary: #141414;
  --bg-elevated: #1a1a1a;
  --border-subtle: #2a2a2a;
  
  /* Neon Accent Colors */
  --accent-cyan: #00f0ff;
  --accent-magenta: #ff00aa;
  --accent-lime: #00ff88;
  --accent-amber: #ffaa00;
  
  /* Glassmorphism */
  --glass-bg: rgba(20, 20, 20, 0.8);
  --glass-border: rgba(255, 255, 255, 0.1);
  --glass-blur: 12px;
}
```

### Glassmorphism Effects

```tsx
import { motion } from 'framer-motion';

export function GlassCard({ children }) {
  return (
    <motion.div
      className="rounded-xl border border-[var(--glass-border)] bg-[var(--glass-bg)] backdrop-blur-[var(--glass-blur)]"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
    >
      {children}
    </motion.div>
  );
}
```

## Native Visualizations (No Grafana Embeds!)

> ⚠️ **Critical**: NEVER embed native Grafana dashboards in user-facing UI. This is the #1 hallmark of a "wrapper" product. Use Grafana internally for infrastructure monitoring, but build bespoke React components for the Darpan dashboard.

### Why Native React?

| Aspect | Grafana Embeds | Native React |
|--------|-----------------|--------------|
| Customization | Limited | Full control |
| Performance | Slow loading | Instant |
| Brand | Generic | Obsidian theme |
| UX | Cluttered | Clean, minimalist |
| Wrapper accusation | Yes! | No |

### Implementation

### Recommended Libraries

| Library | Status | Notes |
|---------|--------|-------|
| **Recharts** | ✅ Currently Used | Already installed in `frontend/package.json` |
| **Tremor** | 🔧 Recommended | Not installed - adds premium components |
| **Visx** | 🔧 Optional | Low-level primitives for custom charts |
| **Nivo** | ❌ Not Recommended | Use Recharts or Tremor instead |

**Current Setup**: The frontend uses `recharts` v2.12.0 for all visualizations. This is functional but lacks the premium "scientific tool" feel. Consider adding Tremor.

### Tremor Integration

```tsx
import { 
  Card, 
  AreaChart, 
  DonutChart, 
  Badge 
} from '@tremor/react';

export function DriftOverview() {
  return (
    <Card className="glass-card">
      <AreaChart
        data={driftData}
        categories={['psi', 'ks_score']}
        colors={['cyan', 'magenta']}
        valueFormatter={(v) => `${(v * 100).toFixed(1)}%`}
      />
    </Card>
  );
}

export function ModelHealth() {
  return (
    <DonutChart
      data={modelStatus}
      category="count"
      colors={['lime', 'amber', 'magenta']}
    />
  );
}
```

### Custom Visx Components

```tsx
import { AreaClosed, LinePath } from '@visx/shape';
import { LinearGradient } from '@visx/gradient';

export function DriftTrendChart({ data }) {
  return (
    <svg width="100%" height={200}>
      <LinearGradient
        id="drift-gradient"
        from="cyan"
        to="magenta"
        fromOpacity={0.4}
        toOpacity={0}
      />
      <AreaClosed
        data={data}
        x={d => xScale(d.timestamp)}
        y={d => yScale(d.drift)}
        yScale={yScale}
        fill="url(#drift-gradient)"
      />
    </svg>
  );
}
```

## Command Palette

A global Cmd+K interface for instant navigation and natural language querying of model metrics.

### Implementation

```tsx
import { Command } from 'cmdk';

export function CommandPalette() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === 'k' && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((open) => !open);
      }
    };
    document.addEventListener('keydown', down);
    return () => document.removeEventListener('keydown', down);
  }, []);

  return (
    <Command.Dialog open={open} onOpenChange={setOpen} className="glass-modal">
      <Command.Input 
        placeholder="Ask about your models..." 
        className="cmd-input"
      />
      <Command.List>
        <Command.Group heading="Models">
          <Command.Item>churn-model v2.1</Command.Item>
          <Command.Item>fraud-detector</Command.Item>
        </Command.Group>
        <Command.Group heading="Metrics">
          <Command.Item>drift score today</Command.Item>
          <Command.Item>accuracy trend</Command.Item>
        </Command.Group>
        <Command.Group heading="Actions">
          <Command.Item>trigger retraining</Command.Item>
          <Command.Item>view alerts</Command.Item>
        </Command.Group>
      </Command.List>
    </Command.Dialog>
  );
}
```

### Natural Language Queries

```tsx
// Convert natural language to metrics
const queryHandlers = {
  'drift': () => ({ type: 'drift', metric: 'psi' }),
  'accuracy': () => ({ type: 'performance', metric: 'accuracy' }),
  'latency p99': () => ({ type: 'latency', percentile: 99 }),
  'cost today': () => ({ type: 'cost', timeframe: 'today' }),
};

function handleQuery(input: string) {
  const keywords = Object.keys(queryHandlers);
  const matched = keywords.find(k => input.includes(k));
  return matched ? queryHandlers[matched]() : null;
}
```

## Dashboard Layout

### Main Dashboard Structure

```tsx
export function Dashboard() {
  return (
    <div className="obsidian-grid">
      {/* Header */}
      <header className="glass-header">
        <Logo />
        <SearchBar />  {/* Cmd+K hint */}
        <WorkspaceSwitcher />
      </header>

      {/* Sidebar */}
      <aside className="glass-sidebar">
        <Navigation />
        <ModelList />
      </aside>

      {/* Main Content */}
      <main className="dashboard-grid">
        {/* KPI Row */}
        <KpiCard title="Active Models" value="12" trend="+2" />
        <KpiCard title="Avg Drift" value="0.08" status="good" />
        <KpiCard title="Alerts" value="3" severity="warning" />
        
        {/* Charts */}
        <DriftTrendChart />
        <PredictionVolume />
        
        {/* Tables */}
        <ModelTable />
        <AlertFeed />
      </main>
    </div>
  );
}
```

## Animations

### Framer Motion Transitions

```tsx
const pageTransition = {
  initial: { opacity: 0, y: 20 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -20 },
  transition: { duration: 0.3, ease: 'easeOut' }
};

export function PageWrapper({ children }) {
  return (
    <motion.div {...pageTransition}>
      {children}
    </motion.div>
  );
}
```

### Micro-interactions

```tsx
// Button hover effect
<motion.button
  whileHover={{ scale: 1.02 }}
  whileTap={{ scale: 0.98 }}
  className="neon-button"
>
  Run Analysis
</motion.button>

// Chart data update animation
<motion.div
  initial={false}
  animate={{ opacity: 1 }}
  transition={{ duration: 0.5 }}
>
  <AreaChart data={data} />
</motion.div>
```

## Color System

### Dark Theme Palette

| Token | Hex | Usage |
|-------|-----|-------|
| `--obsidian-900` | #050505 | Background base |
| `--obsidian-800` | #0a0a0a | Card backgrounds |
| `--obsidian-700` | #141414 | Elevated surfaces |
| `--obsidian-600` | #1a1a1a | Hover states |
| `--obsidian-500` | #2a2a2a | Borders |

### Accent System

| Name | Hex | Usage |
|------|-----|-------|
| Cyan | `#00f0ff` | Primary actions, links |
| Magenta | `#ff00aa` | Alerts, errors |
| Lime | `#00ff88` | Success, positive |
| Amber | `#ffaa00` | Warnings |
| Violet | `#8855ff` | Info, secondary |

## Responsive Design

```css
/* Mobile-first breakpoints */
.obsidian-grid {
  display: grid;
  gap: 1rem;
  padding: 1rem;
}

@media (min-width: 768px) {
  .obsidian-grid {
    grid-template-columns: 240px 1fr;
  }
}

@media (min-width: 1280px) {
  .dashboard-grid {
    grid-template-columns: repeat(4, 1fr);
  }
}
```

## Accessibility

- WCAG 2.2 AA compliant
- Keyboard navigation support
- Focus indicators with neon glow
- Screen reader optimized

## Performance

- Lazy load visualizations
- Use React.memo for charts
- Virtualize long lists
- Optimize animations with `will-change`