"""
Darpan End-to-End Local Demo (Zero External Dependencies).

Demonstrates Darpan's core pipeline locally without requiring Docker or API keys:
1. Edge PII scrubbing (before telemetry leaves the client)
2. Statistical feature drift detection (PSI + KS-test) triggering an alert
3. RAG evaluation suite scoring (faithfulness, relevance, context precision/recall)

Usage:
    python scripts/demo_e2e.py
"""

from __future__ import annotations

import asyncio
import importlib.util
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "backend"))

from app.services.drift import AlertService, DriftService  # noqa: E402
from app.services.evaluation import run_evaluation  # noqa: E402


def _load_pii_scrubber():
    """Load PIIScrubber without requiring optional HTTP SDK deps like requests."""
    spec = importlib.util.spec_from_file_location("darpan_pii", ROOT / "sdk" / "darpan_sdk" / "pii.py")
    assert spec and spec.loader
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod.PIIScrubber


async def main() -> None:
    print("\n=== Darpan End-to-End Demo ===\n")

    # 1. Edge PII Scrubbing
    scrubber = _load_pii_scrubber()()
    raw_event = {
        "user_email": "alice@example.com",
        "ssn": "123-45-6789",
        "age": 34,
        "monthly_spend": 149.50,
    }
    clean_event = scrubber.scrub_dict(raw_event)
    print("1. Edge PII Scrubbing:")
    print(f"   Raw   : {raw_event}")
    print(f"   Clean : {clean_event}\n")

    # 2. Statistical Drift Detection -> Alerting
    baseline_ages = [22.0 + (i % 25) for i in range(200)]
    stable_ages = [23.0 + (i % 25) for i in range(200)]
    drifted_ages = [48.0 + (i % 25) for i in range(200)]

    psi_stable = DriftService.calculate_population_stability_index(baseline_ages, stable_ages)
    ks_stable = DriftService.calculate_ks_statistic(baseline_ages, stable_ages)
    psi_drift = DriftService.calculate_population_stability_index(baseline_ages, drifted_ages)
    ks_drift = DriftService.calculate_ks_statistic(baseline_ages, drifted_ages)
    severity = AlertService.determine_severity(psi_drift)

    print("2. Statistical Drift Detection (feature='age'):")
    print(f"   Stable  batch -> PSI={psi_stable:.4f}, KS={ks_stable:.4f} ({DriftService.classify_drift_severity(psi_stable)})")
    print(f"   Drifted batch -> PSI={psi_drift:.4f}, KS={ks_drift:.4f} ({DriftService.classify_drift_severity(psi_drift)})")
    print(f"   Alert [{severity.upper()}]: {AlertService.generate_alert_message('churn-v1', psi_drift, 0.20)}\n")

    # 3. RAG Evaluation Suite
    eval_cases = [
        {
            "input": "How does Darpan detect data drift?",
            "expected_context": [
                "Darpan detects data drift using Population Stability Index (PSI) and the two-sample Kolmogorov-Smirnov test."
            ],
            "output": "Darpan detects data drift using Population Stability Index (PSI) and the Kolmogorov-Smirnov test.",
            "expected_output": "Darpan uses PSI and the Kolmogorov-Smirnov test to detect data drift.",
        },
        {
            "input": "Does Darpan support self-hosted authentication?",
            "expected_context": [
                "Darpan provides self-hosted JWT authentication with bcrypt password hashing and scoped API keys."
            ],
            "output": "Darpan uses Mars satellites for authentication.",
            "expected_output": "Yes, Darpan uses self-hosted JWT with bcrypt and scoped API keys.",
        },
    ]

    eval_result = await run_evaluation(
        suite_name="darpan-demo-rag-suite",
        evaluator_names=["faithfulness", "relevance", "context_precision", "context_recall"],
        cases=eval_cases,
        threshold=0.5,
    )

    print("3. RAG Evaluation Suite:")
    print(f"   Suite     : {eval_result['suite_name']} (id={eval_result['id'][:8]}...)")
    print(f"   Pass Rate : {eval_result['passed_cases']}/{eval_result['total_cases']} ({eval_result['pass_rate']*100:.0f}%)")
    print(f"   Scores    : {eval_result['summary_scores']}\n")


if __name__ == "__main__":
    asyncio.run(main())
