"""Data profiling API

Provides a privacy-preserving data profile for a given dataset name.
If a dataset CSV exists under /app/data (mounted volume), profiles it; otherwise
returns a synthetic profile for testing.
"""

from __future__ import annotations
import logging
import pandas as pd
from app.privacy_profile import privacy_profile_dataframe

import os
from typing import Any, Dict, List
from fastapi import APIRouter, Depends
from app.security import require_roles
from app.audit import log_action

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/data-profile", tags=["DataProfile"])


def _load_dataset(dataset_name: str) -> pd.DataFrame:
    # Try several common locations for dataset files inside the container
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
    # Fallback to synthetic sample if no file found
    data = {
        "feature_1": [i for i in range(100)],
        "feature_2": [float(i) * 0.5 for i in range(100)],
        "category": ["A" if i % 3 else "B" for i in range(100)],
    }
    return pd.DataFrame(data)


def _summarize_column(name: str, s: pd.Series) -> Dict[str, Any]:
    dtype = str(s.dtype)
    total = len(s)
    missing = int(s.isna().sum())
    missing_pct = (missing / total) if total else 0.0
    unique = int(s.nunique(dropna=True))
    stats: Dict[str, Any] = {
        "dtype": dtype,
        "missing_pct": missing_pct,
        "unique_values": unique,
    }

    if pd.api.types.is_numeric_dtype(s):
        stats.update(
            {
                "min": float(s.min()) if total else None,
                "max": float(s.max()) if total else None,
                "mean": float(s.mean()) if total else None,
                "std": float(s.std()) if total else None,
            }
        )
    else:
        # Categorical/string: provide a small distribution snapshot
        if total:
            top = s.value_counts().idxmax()
            top_count = int(s.value_counts().max())
            stats.update({"top_value": str(top), "top_count": top_count})
        else:
            stats.update({"top_value": None, "top_count": 0})
    return {"name": name, "stats": stats}


def _summarize_dataframe(df: pd.DataFrame) -> Dict[str, Any]:
    cols: List[Dict[str, Any]] = []
    for col in df.columns:
        summary = _summarize_column(col, df[col])
        cols.append(summary)
    return {
        "row_count": int(len(df)),
        "columns": cols,
    }


@router.get("/{dataset_name}/privacy")
async def privacy_profile(
    dataset_name: str, role: str = Depends(require_roles(["admin", "data_scientist"]))
) -> Dict[str, Any]:
    """Return a privacy-preserving profile for the dataset."""
    log_action(
        action="privacy_profile_access",
        user=None,
        user_id=None,
        user_role=role,
        resource=f"data-profile/{dataset_name}",
        details={},
    )
    df = _load_dataset(dataset_name)
    try:
        prof = privacy_profile_dataframe(df)
    except Exception as e:
        logger.warning("Failed to generate privacy profile: %s", e)
        prof = {}
    return {
        "dataset": dataset_name,
        "privacy_profile": prof,
    }


@router.get("/{dataset_name}")
async def data_profile(
    dataset_name: str, role: str = Depends(require_roles(["admin", "data_scientist"]))
) -> Dict[str, Any]:
    """Return a data profile for the given dataset name.

    If the dataset CSV exists at known paths, profile it; otherwise, return a synthetic profile.
    """
    df = _load_dataset(dataset_name)
    profile = _summarize_dataframe(df)
    log_action(
        action="data_profile_access",
        user=None,
        user_id=None,
        user_role=role,
        resource=f"data-profile/{dataset_name}",
        details={"dataset": dataset_name},
    )
    return {
        "dataset": dataset_name,
        "profile": profile,
    }
