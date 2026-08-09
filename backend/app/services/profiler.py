"""Column-level and dataset-level profiling.

This is the core of the "automatic EDA" — every function here is pure
(DataFrame in, plain dict/list out) so it's easy to unit test and easy to
reuse from any router without touching the database or HTTP layer.
"""
from __future__ import annotations

import numpy as np
import pandas as pd


def _is_datetime_like(series: pd.Series, sample_size: int = 50) -> bool:
    """Heuristically detect datetime columns that were loaded as strings."""
    if pd.api.types.is_datetime64_any_dtype(series):
        return True
    if not (series.dtype == object or pd.api.types.is_string_dtype(series)):
        return False

    sample = series.dropna().astype(str).head(sample_size)
    if sample.empty:
        return False

    parsed = pd.to_datetime(sample, errors="coerce", format="mixed")
    return parsed.notna().mean() > 0.9


def classify_columns(df: pd.DataFrame) -> dict:
    """Bucket every column into numerical / categorical / datetime / constant / id_like.

    id_like uses a uniqueness *ratio* (>95%) rather than requiring exact 100%
    uniqueness \u2014 a strict equality check breaks the moment the dataset has
    even one duplicate row, which is exactly the kind of file this product
    is meant to handle.
    """
    numerical, categorical, datetime_cols, constant, id_like = [], [], [], [], []
    row_count = len(df)

    for col in df.columns:
        series = df[col]
        nunique = series.nunique(dropna=True)
        uniqueness_ratio = (nunique / row_count) if row_count else 0.0

        if nunique <= 1:
            constant.append(col)
            continue

        if _is_datetime_like(series):
            datetime_cols.append(col)
            continue

        if pd.api.types.is_numeric_dtype(series):
            # A near-unique integer column usually indicates an identifier
            # (e.g. customer_id) rather than a real metric.
            if pd.api.types.is_integer_dtype(series) and uniqueness_ratio > 0.95:
                id_like.append(col)
            else:
                numerical.append(col)
            continue

        # Non-numeric but near-unique (order refs, emails, free-text ids)
        # behaves like an identifier, not a category with a handful of buckets.
        if uniqueness_ratio > 0.95:
            id_like.append(col)
        else:
            categorical.append(col)

    return {
        "numerical": numerical,
        "categorical": categorical,
        "datetime": datetime_cols,
        "constant": constant,
        "id_like": id_like,
    }


def _safe_float(value) -> float | None:
    """Convert numpy scalars to plain floats, turning NaN/Inf into None so the
    result is always valid JSON (json.dumps chokes on real NaN/Infinity)."""
    if value is None:
        return None
    try:
        f = float(value)
    except (TypeError, ValueError):
        return None
    if np.isnan(f) or np.isinf(f):
        return None
    return round(f, 4)


def column_profile(df: pd.DataFrame, column_types: dict) -> list[dict]:
    """Per-column summary: dtype, missing %, uniqueness, and type-specific stats."""
    numerical = set(column_types["numerical"])
    categorical = set(column_types["categorical"])
    datetime_cols = set(column_types["datetime"])
    constant = set(column_types["constant"])

    profiles = []
    row_count = len(df)

    for col in df.columns:
        series = df[col]
        missing = int(series.isna().sum())
        entry = {
            "name": col,
            "dtype": str(series.dtype),
            "missing_count": missing,
            "missing_pct": round(missing / row_count * 100, 2) if row_count else 0.0,
            "unique_count": int(series.nunique(dropna=True)),
        }

        if col in numerical:
            desc = series.describe()
            entry.update(
                {
                    "type": "numerical",
                    "min": _safe_float(desc.get("min")),
                    "max": _safe_float(desc.get("max")),
                    "mean": _safe_float(desc.get("mean")),
                    "median": _safe_float(series.median()),
                    "std": _safe_float(desc.get("std")),
                }
            )
        elif col in categorical:
            top_values = series.value_counts(dropna=True).head(5)
            entry.update(
                {
                    "type": "categorical",
                    "top_values": [{"value": str(k), "count": int(v)} for k, v in top_values.items()],
                }
            )
        elif col in datetime_cols:
            parsed = pd.to_datetime(series, errors="coerce", format="mixed")
            entry.update(
                {
                    "type": "datetime",
                    "min": str(parsed.min()) if parsed.notna().any() else None,
                    "max": str(parsed.max()) if parsed.notna().any() else None,
                }
            )
        else:
            entry["type"] = "constant" if col in constant else "id_like"

        profiles.append(entry)

    return profiles


def dataset_summary(df: pd.DataFrame, column_types: dict) -> dict:
    """High-level dataset overview: shape, memory, duplicates, missing totals."""
    row_count, col_count = df.shape
    duplicate_count = int(df.duplicated().sum())
    total_cells = row_count * col_count if row_count and col_count else 1
    missing_cells = int(df.isna().sum().sum())

    return {
        "row_count": int(row_count),
        "column_count": int(col_count),
        "duplicate_rows": duplicate_count,
        "duplicate_pct": round(duplicate_count / row_count * 100, 2) if row_count else 0.0,
        "missing_cells": missing_cells,
        "missing_pct": round(missing_cells / total_cells * 100, 2),
        "memory_usage_bytes": int(df.memory_usage(deep=True).sum()),
        "numerical_columns": len(column_types["numerical"]),
        "categorical_columns": len(column_types["categorical"]),
        "datetime_columns": len(column_types["datetime"]),
        "constant_columns": len(column_types["constant"]),
    }


def data_quality_score(summary: dict, profiles: list[dict]) -> float:
    """A simple, explainable 0-100 score: penalize missing data, duplicates,
    and constant/no-signal columns. Not a model — just transparent arithmetic
    a user could recompute by hand, which matters more than precision here."""
    score = 100.0
    score -= min(summary["missing_pct"] * 0.8, 40)
    score -= min(summary["duplicate_pct"] * 1.5, 25)
    if summary["column_count"]:
        constant_ratio = summary["constant_columns"] / summary["column_count"]
        score -= min(constant_ratio * 20, 15)
    return round(max(score, 0.0), 1)
