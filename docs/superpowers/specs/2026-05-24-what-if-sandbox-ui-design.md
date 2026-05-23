# What-If Sandbox UI — Design Spec

## Overview
A frontend page for the What-If Sandbox feature that lets ML teams upload a proposal CSV dataset, predict drift against a model's baseline, and interactively explore results including a threshold "what-if" slider.

## Backend API
- `POST /api/v1/sandbox/analyze` — Upload CSV + model_id → `DriftPredictionResponse`
- `GET /api/v1/sandbox/models` — List available models

## Page Structure (`/sandbox`)

### Layout
Single column, max-w-5xl, using the standard app layout with sidebar.

### 1. Upload Card
- Model selector dropdown (populated from `GET /sandbox/models`)
- CSV file input (drag-and-drop or file picker)
- "Analyze" button
- Loading state: skeleton card replaces results area

### 2. Summary Cards Row (4 cards)
| Card | Content |
|------|---------|
| Drift Prediction | Yes/No badge (green/red) |
| Time to Drift | "within 24h/48h/7d" or "none" |
| Confidence | Percentage with color coding |
| Severity | critical/warning/none badge |

### 3. Threshold "What-If" Slider
- Slider component (0.0–1.0, step 0.01), defaulting to the system PSI threshold
- PSI scores per feature come from the server response (unchanged)
- Dragging the slider client-side reclassifies each feature: PSI ≥ threshold = drifting
- Aggregate drift prediction recalculates: if any feature drifts → "Drift Expected"
- Severity recalculates: count of drifting features (0=none, 1-2=warning, 3+=critical)
- Summary cards update in real-time as slider moves
- Visual indicator line on each feature's PSI bar showing where the threshold sits

### 4. Feature Analysis
Each feature in a card row:
- Feature name
- PSI progress bar (green < 0.1, yellow < 0.2, red ≥ 0.2 by default — threshold slider moves the boundary)
- Inline mini distribution preview: SVG showing baseline mean vs proposed mean
- PSI value + severity badge

### 5. Recommendation Banner
- Color-coded left border (red/amber/green)
- LLM analysis text (if available)
- Recommendation text
- "Create Alert Rule" button (navigates to `/alerts/rules`)

## Components Used
- `Card`, `Button`, `Badge`, `Slider`, `Progress`, `Select`, `Skeleton`
- Inline SVG for distribution sparklines (no charting library dependency)
- `Alert`-style banner for recommendation

## Supporting Changes

### Sidebar (`app-sidebar.tsx`)
Add to Platform group:
```ts
{ title: "What-If Sandbox", url: "/sandbox", icon: FlaskConical }
```

### API Client (`lib/api.ts`)
```ts
class SandboxClient {
  async analyze(file: File, modelId: string): Promise<SandboxAnalyzeResponse>
  async listModels(): Promise<SandboxModel[]>
}
```

### Types (`types/api.ts`)
- `SandboxAnalyzeResponse` — matches `DriftPredictionResponse` from backend
- `SandboxModel` — `{ id: string, name: string, lastBaseline: string }`

## Edge Cases & States
- **No file selected**: Analyze button disabled
- **Upload error**: Toast notification with error message
- **Analysis error**: Inline alert with retry button
- **Empty model list**: Disabled selector with "No models available" message
- **Large CSV**: Show "Processing..." state with spinner
- **Threshold at extremes**: All features green (slider at 1.0) or all red (slider at 0.0) — still render cleanly

## Testing
- E2E tests in `frontend/tests/sections/` following existing patterns
- Cover: page loads, upload interaction, results display, threshold slider updates
- Auth-dependent tests for authenticated routes
