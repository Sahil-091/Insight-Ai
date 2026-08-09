"""Pydantic schemas for dataset upload, listing, and profile responses."""
from datetime import datetime
from typing import Optional
from uuid import UUID

from pydantic import BaseModel, ConfigDict


class DatasetOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    filename: str
    file_type: str
    size_bytes: int
    row_count: Optional[int] = None
    column_count: Optional[int] = None
    quality_score: Optional[float] = None
    status: str
    uploaded_at: datetime


class ColumnProfile(BaseModel):
    name: str
    dtype: str
    type: str
    missing_count: int
    missing_pct: float
    unique_count: int
    min: Optional[float] = None
    max: Optional[float] = None
    mean: Optional[float] = None
    median: Optional[float] = None
    std: Optional[float] = None
    top_values: Optional[list[dict]] = None


class DatasetSummary(BaseModel):
    row_count: int
    column_count: int
    duplicate_rows: int
    duplicate_pct: float
    missing_cells: int
    missing_pct: float
    memory_usage_bytes: int
    numerical_columns: int
    categorical_columns: int
    datetime_columns: int
    constant_columns: int


class UploadResponse(BaseModel):
    dataset: DatasetOut
    summary: DatasetSummary
    columns: list[ColumnProfile]
    quality_score: float
