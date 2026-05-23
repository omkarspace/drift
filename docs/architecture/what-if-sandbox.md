# The "What-If" Sandbox

Allow users to upload a proposed dataset before deploying a model. Darpan analyzes it and predicts drift before it happens.

## Concept

```
┌─────────────┐     ┌─────────────┐     ┌─────────────┐
│   User      │────▶│   Upload    │────▶│   Darpan    │
│   uploads   │     │  proposed   │     │   analyzes  │
│   dataset   │     │  dataset    │     │   predict   │
└─────────────┘     └─────────────┘     └─────────────┘
                                                │
                                                ▼
                                         ┌─────────────┐
                                         │  Prediction │
                                         │  "Drift in  │
                                         │  48 hours"  │
                                         └─────────────┘
```

## API Endpoint

```python
@router.post("/api/v1/sandbox/analyze")
async def analyze_proposed_dataset(
    dataset: UploadFile,
    model_id: str,
    current_baseline: str = "last_30_days"
):
    """
    Analyze proposed dataset before deployment.
    Predicts if drift will be triggered.
    """
    # 1. Load the proposed dataset
    proposed_data = await load_dataset(dataset)
    
    # 2. Get current baseline from ClickHouse
    baseline = await get_baseline_data(
        model_id=model_id,
        timeframe=current_baseline
    )
    
    # 3. Run prediction analysis
    sandbox = WhatIfSandbox()
    prediction = await sandbox.predict_drift(
        baseline=baseline,
        proposed=proposed_data
    )
    
    return prediction
```

## Sandbox Engine

```python
class WhatIfSandbox:
    """Predict drift before it happens"""
    
    def __init__(self, llm_client=None):
        self.llm = llm_client
    
    async def predict_drift(self, baseline, proposed) -> DriftPrediction:
        """
        Analyze proposed data and predict future drift
        """
        results = {}
        
        # 1. Feature distribution comparison
        for feature in proposed.columns:
            baseline_dist = baseline[feature].describe()
            proposed_dist = proposed[feature].describe()
            
            # Calculate expected drift
            drift_score = self._calculate_drift_score(
                baseline_dist, 
                proposed_dist
            )
            
            results[feature] = {
                "expected_drift": drift_score,
                "severity": self._classify_severity(drift_score),
                "projection": self._project_timeline(drift_score)
            }
        
        # 2. Overall prediction
        overall_drift = sum(r["expected_drift"] for r in results.values()) / len(results)
        
        # 3. Generate human-readable prediction
        prediction = self._generate_prediction(results, overall_drift)
        
        # 4. LLM analysis for root cause
        if self.llm:
            analysis = await self.llm.complete(
                self._build_prediction_prompt(results)
            )
            prediction.llm_analysis = analysis
        
        return prediction
    
    def _calculate_drift_score(self, baseline, proposed) -> float:
        """Calculate expected drift score"""
        # Use PSI formula
        baseline_hist = np.histogram(baseline, bins=20)
        proposed_hist = np.histogram(proposed, bins=20)
        
        psi = self._calculate_psi(baseline_hist, proposed_hist)
        return psi
    
    def _project_timeline(self, drift_score: float) -> str:
        """Project when drift will trigger"""
        if drift_score > 0.3:
            return "within 24 hours"
        elif drift_score > 0.2:
            return "within 48 hours"
        elif drift_score > 0.1:
            return "within 7 days"
        else:
            return "no drift expected"
    
    def _generate_prediction(self, results, overall) -> DriftPrediction:
        """Generate prediction object"""
        severity = "critical" if overall > 0.3 else "warning" if overall > 0.1 else "none"
        
        return DriftPrediction(
            will_trigger_drift=overall > 0.1,
            time_to_drift=self._project_timeline(overall),
            severity=severity,
            confidence=self._calculate_confidence(results),
            feature_analysis=results,
            recommendation=self._get_recommendation(severity)
        )
```

## Response Structure

```json
{
  "will_trigger_drift": true,
  "time_to_drift": "within 48 hours",
  "severity": "warning",
  "confidence": 0.85,
  "analysis": {
    "income": {
      "expected_drift": 0.35,
      "severity": "high",
      "projection": "within 24 hours"
    },
    "age": {
      "expected_drift": 0.12,
      "severity": "low",
      "projection": "within 7 days"
    }
  },
  "llm_analysis": "The proposed dataset shows a 40% increase in high-income users (>100k), which differs significantly from your training distribution. This will likely trigger concept drift as the model encounters an unseen demographic.",
  "recommendation": "We recommend retraining on a dataset that includes more high-income samples before deploying this data."
}
```

## UI Component

```tsx
// frontend/components/WhatIfSandbox.tsx

export function WhatIfSandbox() {
  const [file, setFile] = useState<File | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [result, setResult] = useState<DriftPrediction | null>(null);

  const analyze = async () => {
    if (!file) return;
    setAnalyzing(true);
    
    const formData = new FormData();
    formData.append('dataset', file);
    
    const response = await fetch('/api/v1/sandbox/analyze', {
      method: 'POST',
      body: formData
    });
    
    setResult(await response.json());
    setAnalyzing(false);
  };

  return (
    <div className="glass-card p-6">
      <h2 className="text-xl font-semibold mb-4">What-If Sandbox</h2>
      
      <div className="border-2 border-dashed border-obsidian-600 rounded-lg p-8 text-center">
        <input 
          type="file" 
          accept=".csv,.parquet"
          onChange={(e) => setFile(e.target.files?.[0] || null)}
          className="hidden"
          id="dataset-upload"
        />
        <label htmlFor="dataset-upload" className="cursor-pointer">
          <Upload className="w-12 h-12 mx-auto mb-4 text-cyan-400" />
          <p>Drop your proposed dataset here</p>
          <p className="text-sm text-obsidian-400">CSV or Parquet</p>
        </label>
      </div>

      {file && (
        <button 
          onClick={analyze}
          disabled={analyzing}
          className="neon-button w-full mt-4"
        >
          {analyzing ? 'Analyzing...' : 'Predict Drift'}
        </button>
      )}

      {result && (
        <div className="mt-6">
          {result.will_trigger_drift ? (
            <div className="bg-magenta/20 border border-magenta rounded-lg p-4">
              <h3 className="text-magenta font-bold">
                ⚠️ Drift predicted: {result.time_to_drift}
              </h3>
              <p className="mt-2">{result.llm_analysis}</p>
            </div>
          ) : (
            <div className="bg-lime/20 border border-lime rounded-lg p-4">
              <h3 className="text-lime font-bold">
                ✅ No drift expected
              </h3>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
```

## Integration with CI/CD

```yaml
# .github/workflows/pre-deploy-check.yml
name: Pre-Deploy Drift Check

on:
  pull_request:
    paths:
      - 'models/**'

jobs:
  check-drift:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      
      - name: Run Darpan What-If Analysis
        uses: darpanai/what-if-action@v1
        with:
          model-path: ${{ github.event.inputs.model_path }}
          dataset-path: ${{ github.event.inputs.dataset }}
        
      - name: Fail if drift predicted
        if: steps.check-drift.outputs.will_trigger_drift == 'true'
        run: |
          echo "❌ Drift will be triggered within ${{ steps.check-drift.outputs.time_to_drift }}"
          exit 1
```

## Benefits

| Benefit | Description |
|---------|-------------|
| **Proactive** | Catch drift before production |
| **Safe** | Test without risking production |
| **CI/CD** | Integrate into deployment pipeline |
| **Confidence** | Data-driven deployment decisions |