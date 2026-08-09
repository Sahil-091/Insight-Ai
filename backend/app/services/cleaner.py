"""Detects data-quality issues and applies one-click cleaning actions."""
from __future__ import annotations

import pandas as pd

from app.utils.formatters import severity_weight


def detect_outliers_iqr(series: pd.Series) -> dict:
    """IQR-based outlier detection for a single numerical column."""
    clean = series.dropna()
    if len(clean) < 4:
        return {"count": 0, "pct": 0.0, "lower_bound": None, "upper_bound": None}

    q1, q3 = clean.quantile(0.25), clean.quantile(0.75)
    iqr = q3 - q1
    lower, upper = q1 - 1.5 * iqr, q3 + 1.5 * iqr
    outliers = clean[(clean < lower) | (clean > upper)]

    return {
        "count": int(len(outliers)),
        "pct": round(len(outliers) / len(clean) * 100, 2),
        "lower_bound": round(float(lower), 4),
        "upper_bound": round(float(upper), 4),
    }


def build_cleaning_report(df: pd.DataFrame, column_types: dict) -> dict:
    """A structured list of detected issues, each with a plain-English recommendation."""
    issues = []

    duplicate_count = int(df.duplicated().sum())
    if duplicate_count > 0:
        issues.append(
            {
                "id": "duplicate_rows",
                "severity": "medium",
                "title": f"{duplicate_count} duplicate row(s) found",
                "recommendation": "Remove exact duplicate rows to avoid double-counting in statistics.",
                "affected_columns": [],
            }
        )

    for col in df.columns:
        missing_pct = float(df[col].isna().mean() * 100)
        if missing_pct > 0:
            severity = "high" if missing_pct > 30 else "medium" if missing_pct > 5 else "low"
            issues.append(
                {
                    "id": f"missing_{col}",
                    "severity": severity,
                    "title": f'"{col}" is missing {missing_pct:.1f}% of values',
                    "recommendation": (
                        "Consider dropping this column."
                        if missing_pct > 60
                        else "Fill with the median (numeric) or most frequent value (categorical)."
                    ),
                    "affected_columns": [col],
                }
            )

    for col in column_types["numerical"]:
        outliers = detect_outliers_iqr(df[col])
        if outliers["count"] > 0:
            issues.append(
                {
                    "id": f"outliers_{col}",
                    "severity": "low" if outliers["pct"] < 5 else "medium",
                    "title": f'"{col}" has {outliers["count"]} potential outlier(s)',
                    "recommendation": "Review before removing \u2014 outliers are sometimes the most important rows.",
                    "affected_columns": [col],
                }
            )

    for col in column_types["constant"]:
        issues.append(
            {
                "id": f"constant_{col}",
                "severity": "low",
                "title": f'"{col}" has the same value in every row',
                "recommendation": "Safe to drop \u2014 a constant column carries no signal for analysis or modeling.",
                "affected_columns": [col],
            }
        )

    issues.sort(key=lambda issue: severity_weight(issue["severity"]))

    return {"issue_count": len(issues), "issues": issues}


def apply_cleaning(
    df: pd.DataFrame, column_types: dict, actions: list[str] | None = None
) -> tuple[pd.DataFrame, dict]:
    """Apply one-click cleaning. `actions` restricts which steps run; defaults to all three.

    Supported actions: drop_duplicates, fill_missing, drop_constant_columns
    """
    actions = actions or ["drop_duplicates", "fill_missing", "drop_constant_columns"]
    cleaned = df.copy()
    log: dict = {}

    if "drop_duplicates" in actions:
        before = len(cleaned)
        cleaned = cleaned.drop_duplicates()
        log["duplicates_removed"] = before - len(cleaned)

    if "drop_constant_columns" in actions and column_types["constant"]:
        existing = [c for c in column_types["constant"] if c in cleaned.columns]
        cleaned = cleaned.drop(columns=existing)
        log["constant_columns_dropped"] = existing

    if "fill_missing" in actions:
        filled: dict[str, str] = {}
        for col in column_types["numerical"]:
            if col in cleaned.columns and cleaned[col].isna().any():
                median = cleaned[col].median()
                cleaned[col] = cleaned[col].fillna(median)
                filled[col] = "median"
        for col in column_types["categorical"]:
            if col in cleaned.columns and cleaned[col].isna().any():
                mode = cleaned[col].mode()
                fill_value = mode.iloc[0] if not mode.empty else "Unknown"
                cleaned[col] = cleaned[col].fillna(fill_value)
                filled[col] = "mode"
        log["columns_filled"] = filled

    return cleaned, log
