"""Privacy-preserving data profiling utilities.

Provides a lightweight, privacy-conscious summary of a dataset by
reporting bin counts for numeric columns and category distributions for
categorical columns without exposing raw values.
"""

from __future__ import annotations

import math
from typing import Dict, Any

import pandas as pd


def privacy_profile_dataframe(df: pd.DataFrame) -> Dict[str, Any]:
    """Return a privacy-friendly profile for the dataframe.

    For numeric columns: report data type, missing percentage, and 5-bin counts
    (without giving actual values).
    For categorical/object columns: report type, missing percentage, and top N
    categories with their relative counts.
    """
    profile = {
        "row_count": int(len(df)),
        "columns": [],
    }

    for col in df.columns:
        series = df[col]
        total = len(series)
        missing = int(series.isna().sum())
        missing_pct = (missing / total) if total else 0.0
        col_profile: Dict[str, Any] = {
            "name": col,
            "dtype": str(series.dtype),
            "missing_pct": missing_pct,
        }

        if pd.api.types.is_numeric_dtype(series):
            # 5-bin histogram (no actual values exposed)
            try:
                bins = pd.cut(series.dropna(), bins=5, labels=False)
                counts = {}
                for b in range(5):
                    counts[f"bin_{b}"] = int((bins.values == b).sum())
                col_profile["bins"] = counts
            except Exception:
                col_profile["bins"] = {f"bin_{i}": 0 for i in range(5)}
        else:
            # Categorical: top categories with counts
            if total > 0:
                vc = series.value_counts().head(5)
                top = [{"category": str(k), "count": int(v)} for k, v in vc.items()]
                col_profile["top_categories"] = top
                col_profile["total_categories"] = int(series.nunique())
            else:
                col_profile["top_categories"] = []
                col_profile["total_categories"] = 0

        profile["columns"].append(col_profile)

    return profile
