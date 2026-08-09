"""Small validation helpers shared across routers."""
from __future__ import annotations

import pandas as pd


def ensure_column_exists(df: pd.DataFrame, column: str) -> None:
    """Raise ValueError if `column` isn't in the DataFrame. Routers translate
    this into a 404 — kept as a plain ValueError here so this stays reusable
    outside of any web framework."""
    if column not in df.columns:
        raise ValueError(f'Column "{column}" not found in dataset.')


def ensure_numeric_column(df: pd.DataFrame, column: str) -> None:
    ensure_column_exists(df, column)
    if not pd.api.types.is_numeric_dtype(df[column]):
        raise ValueError(f'Column "{column}" is not numerical.')
