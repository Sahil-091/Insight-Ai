"""
Rule-based ML task-type detection and model recommendations.

Deliberately NOT an LLM call — this is fast, deterministic, explainable
arithmetic on the column profile. The product spec is explicit that this
system recommends and explains, and never trains automatically; keeping it
rule-based (rather than routing it through an AI model) makes that guarantee
structural rather than a matter of prompting discipline.
"""
from __future__ import annotations

import pandas as pd

# Above this many distinct values, a numerical column reads as a continuous
# quantity (regression) rather than a small set of classes (classification).
CONTINUOUS_CARDINALITY_THRESHOLD = 15


def suggest_ml_tasks(df: pd.DataFrame, column_types: dict, target: str | None = None) -> list[dict]:
    """Suggest ML task type(s), candidate algorithms, and plain-English reasoning.

    With a `target` column: suggests classification or regression (plus time
    series if a datetime column is also present). Without one: suggests
    whichever unsupervised/structural tasks the column mix supports.
    """
    numerical = column_types["numerical"]
    datetime_cols = column_types["datetime"]

    if target:
        return _suggest_for_target(df, target, datetime_cols)

    suggestions: list[dict] = []

    if datetime_cols and numerical:
        suggestions.append(_time_series_suggestion(datetime_cols[0], target=None))

    if len(numerical) >= 2:
        suggestions.append(
            {
                "task": "clustering",
                "confidence": "medium",
                "target": None,
                "reason": (
                    "No target column was specified. With multiple numerical columns, clustering "
                    "can reveal natural groupings without needing labeled data."
                ),
                "algorithms": ["K-Means", "DBSCAN", "Hierarchical Clustering"],
            }
        )

    if not suggestions:
        suggestions.append(
            {
                "task": "none",
                "confidence": "low",
                "target": None,
                "reason": "Not enough numerical structure was found to suggest a specific ML task yet.",
                "algorithms": [],
            }
        )

    return suggestions


def _suggest_for_target(df: pd.DataFrame, target: str, datetime_cols: list[str]) -> list[dict]:
    if target not in df.columns:
        raise ValueError(f'Column "{target}" not found in dataset.')

    series = df[target]
    nunique = int(series.nunique(dropna=True))
    is_numeric = pd.api.types.is_numeric_dtype(series)

    suggestions: list[dict] = []

    if is_numeric and nunique > CONTINUOUS_CARDINALITY_THRESHOLD:
        suggestions.append(
            {
                "task": "regression",
                "confidence": "high",
                "target": target,
                "reason": (
                    f'"{target}" is numerical with {nunique} distinct values \u2014 that looks like a '
                    "continuous quantity, which regression predicts directly."
                ),
                "algorithms": ["Linear Regression", "Random Forest Regressor", "Gradient Boosting (XGBoost)"],
            }
        )
        if datetime_cols:
            suggestions.append(_time_series_suggestion(datetime_cols[0], target))
    else:
        suggestions.append(
            {
                "task": "classification",
                "confidence": "high" if nunique <= 10 else "medium",
                "target": target,
                "reason": (
                    f'"{target}" has {nunique} distinct value(s) \u2014 that reads as a set of categories '
                    "to predict, not a continuous number."
                ),
                "algorithms": (
                    ["Logistic Regression", "Random Forest Classifier", "Gradient Boosting Classifier"]
                    if nunique <= 2
                    else ["Random Forest Classifier", "Gradient Boosting Classifier", "Multinomial Logistic Regression"]
                ),
            }
        )

    return suggestions


def _time_series_suggestion(datetime_col: str, target: str | None) -> dict:
    subject = f'"{target}"' if target else "a metric"
    return {
        "task": "time_series",
        "confidence": "medium",
        "target": target,
        "reason": (
            f'A datetime column ("{datetime_col}") is present. If each row tracks {subject} at a point '
            "in time, forecasting may fit better than a one-shot prediction."
        ),
        "algorithms": ["ARIMA / SARIMA", "Prophet", "Gradient Boosting with lag features"],
    }
