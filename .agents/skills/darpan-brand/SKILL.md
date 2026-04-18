---
name: darpan-brand
description: Applies Darpan's official brand identity (colors, typography, and visual metaphors) to UI code, documentation, reports, and marketing assets. Use it whenever creating or modifying front-end code, designing new components, or generating branded documents like PDFs/DOCX/PPTX for the Darpan ML monitoring platform.
---

# Darpan Brand Guidelines

Use this skill to ensure consistency with the Darpan brand across all platform surfaces.

## 1. Brand Essence: "The Reflexive Mirror"
- **Darpan** (Hindi for "Mirror") reflects the internal state of Machine Learning models.
- **Design Principles**: Precision, Transparency, Depth.
- **Visual Style**: Glassmorphism with deep navy surfaces and vibrant cyan/indigo accents.

## 2. Color System

### Primary Palette (Dark Mode Default)
| Role | Color | CSS Variable |
|---|---|---|
| Background | `#020617` | `--background` |
| Surface | `#0f172a` | `--surface` |
| Secondary Surface | `#1e293b` | `--surface-secondary` |
| Primary Accent (Healthy) | `#22d3ee` | `--accent-primary` |
| Secondary Accent (Observe) | `#818cf8` | `--accent-secondary` |
| Alert Accent (Drift/Error) | `#f43f5e` | `--accent-alert` |

### Light Mode
- **Background**: `#f8fafc`
- **Surface**: `#ffffff`
- **Accent Primary**: `#0891b2`
- **Accent Secondary**: `#4f46e5`

## 3. Typography
- **Headings**: `Outfit` (Sans-serif, Geometric) -> Fallback: `system-ui`
- **Body & Data**: `Geist Sans` or `Inter` -> Fallback: `sans-serif`
- **Monospace**: `Geist Mono` or `JetBrains Mono`

## 4. Component Styling Patterns

### Glass Panels
- Use `backdrop-blur-xl` and `bg-opacity-80`.
- Borders: `1px solid rgba(255, 255, 255, 0.1)`.
- Sharpness: Rounded corners of `12px` (`rounded-xl`).

### Reflections & Gradients
- Backgrounds: Deep navy with subtle radial mesh gradients of cyan and indigo.
- Glow: Small vibrant cyan glows behind primary metric cards.

## 5. Terminology Consistency
- Refer to monitoring as "Reflection".
- Refer to thresholds as "Mirror Limits".
- Refer to the system state as "Reflexive Health".

## 6. Usage Examples

### Tailwind UI Card
```html
<div class="bg-surface/80 backdrop-blur-xl border border-white/10 rounded-xl p-6 shadow-2xl">
  <h3 class="font-outfit text-accent-primary text-lg font-bold">Model Health</h3>
  <div class="mt-4 text-geist text-sm text-slate-300">
    Steady reflection detected across all features.
  </div>
</div>
```

### PDF Header (using skill-pdf patterns)
- Use Deep Space Navy (`#020617`) for the header strip.
- Use Cyber Cyan (`#22d3ee`) for section dividers.
- Use Outfit font for the Title.
