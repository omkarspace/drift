import logging
from datetime import datetime
import os
import pandas as pd
from typing import Any, Dict

from fastapi import APIRouter, Depends

from app.security import require_roles

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/unstructured-drift", tags=["UnstructuredDrift"])


def _load_dataset_local(dataset_name: str) -> pd.DataFrame:
    # Try common dataset paths; mirror logic used by data_profile for consistency
    candidates = [
        f"/app/data/{dataset_name}.csv",
        f"/workspace/{dataset_name}.csv",
        f"/data/{dataset_name}.csv",
    ]
    for path in candidates:
        if os.path.exists(path) and os.path.getsize(path) > 0:
            try:
                return pd.read_csv(path)
            except (pd.errors.ParserError, pd.errors.EmptyDataError):
                continue
    # Fallback synthetic dataset with some text fields
    data = {
        "id": list(range(10)),
        "text": [
            "sample text data" if i % 2 == 0 else "another sample text"
            for i in range(10)
        ],
        "category": ["A" if i % 3 == 0 else "B" for i in range(10)],
        "value": [float(i) for i in range(10)],
    }
    return pd.DataFrame(data)


def _text_entropy(text: str) -> float:
    if not text:
        return 0.0
    from collections import Counter
    import math

    counts = Counter(text)
    total = len(text)
    if total == 0:
        return 0.0
    entropy = 0.0
    for cnt in counts.values():
        p = cnt / total
        entropy -= p * math.log2(p)
    return entropy


def _compute_text_drift(df: pd.DataFrame) -> Dict[str, Any]:
    string_cols = [c for c in df.columns if df[c].dtype == object]
    if not string_cols:
        return {
            "score": 0.0,
            "entropy": 0.0,
            "text_length": 0,
            "columns_considered": [],
        }
    texts = []
    for c in string_cols:
        texts.extend(
            [str(v) for v in df[c].astype(str).dropna().tolist() if str(v) != "nan"]
        )
    text = " ".join(texts)
    entropy = _text_entropy(text)
    score = min(1.0, entropy / 7.0)
    return {
        "score": score,
        "entropy": entropy,
        "text_length": len(text),
        "columns_considered": string_cols,
    }


@router.get("/{dataset_name}")
async def unstructured_drift_endpoint(
    dataset_name: str,
    role: str = Depends(
        require_roles(["admin", "ml_engineer", "ops", "data_scientist"])
    ),
):
    df = _load_dataset_local(dataset_name)
    drift = _compute_text_drift(df)
    return {
        "dataset": dataset_name,
        "drift": drift,
        "computed_at": datetime.utcnow().isoformat() + "Z",
    }
