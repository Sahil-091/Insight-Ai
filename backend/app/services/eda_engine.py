"""Statistical exploration: correlation matrix, distributions, feature-importance proxy."""
from __future__ import annotations

import numpy as np
import pandas as pd


def correlation_matrix(df: pd.DataFrame, numerical_columns: list[str]) -> dict:
    """Pearson correlation matrix for numerical columns, formatted for the frontend."""
    if len(numerical_columns) < 2:
        return {"columns": numerical_columns, "matrix": []}

    corr = df[numerical_columns].corr(numeric_only=True).round(3)
    corr = corr.fillna(0)

    return {"columns": list(corr.columns), "matrix": corr.to_numpy().tolist()}


def strong_correlations(corr_result: dict, threshold: float = 0.7) -> list[dict]:
    """Flag column pairs with |correlation| above the threshold \u2014 the
    'these two are redundant, consider dropping one' signal."""
    columns = corr_result["columns"]
    matrix = corr_result["matrix"]
    pairs = []

    for i in range(len(columns)):
        for j in range(i + 1, len(columns)):
            value = matrix[i][j]
            if abs(value) >= threshold:
                pairs.append({"column_a": columns[i], "column_b": columns[j], "correlation": value})

    return sorted(pairs, key=lambda p: -abs(p["correlation"]))


def distribution(df: pd.DataFrame, column: str, bins: int = 10) -> dict:
    """Histogram bucket data for a single numerical column."""
    series = pd.to_numeric(df[column], errors="coerce").dropna()
    if series.empty:
        return {"column": column, "bins": []}

    counts, edges = np.histogram(series, bins=bins)
    return {
        "column": column,
        "bins": [
            {"range": f"{edges[i]:.2f}\u2013{edges[i + 1]:.2f}", "count": int(counts[i])}
            for i in range(len(counts))
        ],
    }


def categorical_breakdown(df: pd.DataFrame, column: str, top_n: int = 10) -> dict:
    """Value counts for a categorical column \u2014 feeds bar/pie charts."""
    counts = df[column].value_counts(dropna=True).head(top_n)
    return {
        "column": column,
        "values": [{"label": str(k), "count": int(v)} for k, v in counts.items()],
    }


def feature_importance_proxy(df: pd.DataFrame, target: str, numerical_columns: list[str]) -> list[dict]:
    """A fast, model-free importance proxy: absolute correlation with the target column.

    Deliberately lightweight (no model training) so it can run synchronously
    right after upload. Real trained-model feature importances are a Phase 4
    concern, computed on request once a user picks a target + task type.
    """
    if target not in df.columns or not pd.api.types.is_numeric_dtype(df[target]):
        return []

    scores = []
    for col in numerical_columns:
        if col == target:
            continue
        corr = df[[col, target]].corr(numeric_only=True).iloc[0, 1]
        if pd.notna(corr):
            scores.append({"column": col, "importance": round(abs(float(corr)), 4)})

    return sorted(scores, key=lambda s: -s["importance"])


def boxplot_stats(df: pd.DataFrame, column: str) -> dict:
    """Five-number summary + outlier points for a single numerical column,
    using the same IQR convention as cleaner.detect_outliers_iqr so the
    boxplot whiskers agree with what the cleaning report calls an outlier."""
    series = pd.to_numeric(df[column], errors="coerce").dropna()
    if len(series) < 4:
        return {"column": column, "min": None, "q1": None, "median": None, "q3": None, "max": None, "outliers": []}

    q1, q3 = series.quantile(0.25), series.quantile(0.75)
    iqr = q3 - q1
    lower_fence, upper_fence = q1 - 1.5 * iqr, q3 + 1.5 * iqr

    within_fence = series[(series >= lower_fence) & (series <= upper_fence)]
    outliers = series[(series < lower_fence) | (series > upper_fence)]

    return {
        "column": column,
        "min": round(float(within_fence.min()), 4) if not within_fence.empty else round(float(series.min()), 4),
        "q1": round(float(q1), 4),
        "median": round(float(series.median()), 4),
        "q3": round(float(q3), 4),
        "max": round(float(within_fence.max()), 4) if not within_fence.empty else round(float(series.max()), 4),
        # capped so a huge dataset with many outliers doesn't blow up the response
        "outliers": [round(float(v), 4) for v in outliers.head(200).tolist()],
    }


def scatter_data(df: pd.DataFrame, x_column: str, y_column: str, max_points: int = 500) -> dict:
    """Paired (x, y) points for a scatterplot, sampled down if the dataset is
    large \u2014 500 points reads the same as 50,000 on a scatterplot and is far
    cheaper to ship and render."""
    subset = df[[x_column, y_column]].apply(pd.to_numeric, errors="coerce").dropna()
    if len(subset) > max_points:
        subset = subset.sample(max_points, random_state=42)

    return {
        "x_column": x_column,
        "y_column": y_column,
        "points": [{"x": round(float(row[0]), 4), "y": round(float(row[1]), 4)} for row in subset.itertuples(index=False)],
    }


def violin_data(df: pd.DataFrame, column: str, group_by: str | None = None, resolution: int = 50) -> dict:
    """Kernel density estimate for a numerical column, optionally split into
    one KDE per category of `group_by` \u2014 which is exactly a violin plot's
    underlying data (a smoothed distribution shape per group).
    """
    from scipy import stats as scipy_stats

    def kde_for(values: pd.Series) -> dict | None:
        values = values.dropna()
        if len(values) < 5 or values.nunique() < 2:
            return None
        kde = scipy_stats.gaussian_kde(values)
        xs = np.linspace(float(values.min()), float(values.max()), resolution)
        ys = kde(xs)
        return {
            "min": round(float(values.min()), 4),
            "max": round(float(values.max()), 4),
            "x": [round(float(v), 4) for v in xs],
            "density": [round(float(v), 6) for v in ys],
        }

    groups = []
    if group_by and group_by in df.columns:
        for cat_value, group_df in df.groupby(group_by, observed=True):
            series = pd.to_numeric(group_df[column], errors="coerce")
            result = kde_for(series)
            if result:
                groups.append({"group": str(cat_value), **result})
    else:
        series = pd.to_numeric(df[column], errors="coerce")
        result = kde_for(series)
        if result:
            groups.append({"group": "all", **result})

    return {"column": column, "group_by": group_by, "groups": groups}
