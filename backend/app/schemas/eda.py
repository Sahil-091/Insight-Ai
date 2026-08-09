"""Pydantic schemas for EDA endpoints."""
from pydantic import BaseModel


class CorrelationMatrix(BaseModel):
    columns: list[str]
    matrix: list[list[float]]
    strong_pairs: list[dict]


class DistributionResponse(BaseModel):
    column: str
    bins: list[dict]


class CategoricalBreakdown(BaseModel):
    column: str
    values: list[dict]


class FeatureImportanceResponse(BaseModel):
    target: str
    importances: list[dict]


class BoxplotResponse(BaseModel):
    column: str
    min: float | None
    q1: float | None
    median: float | None
    q3: float | None
    max: float | None
    outliers: list[float]


class ScatterResponse(BaseModel):
    x_column: str
    y_column: str
    points: list[dict]


class ViolinResponse(BaseModel):
    column: str
    group_by: str | None
    groups: list[dict]
