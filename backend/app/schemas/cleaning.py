"""Pydantic schemas for the cleaning-report and apply-cleaning endpoints."""
from typing import Optional

from pydantic import BaseModel


class CleaningIssue(BaseModel):
    id: str
    severity: str
    title: str
    recommendation: str
    affected_columns: list[str]


class CleaningReport(BaseModel):
    dataset_id: str
    issue_count: int
    issues: list[CleaningIssue]


class ApplyCleaningRequest(BaseModel):
    actions: Optional[list[str]] = None  # subset of: drop_duplicates, fill_missing, drop_constant_columns


class ApplyCleaningResponse(BaseModel):
    dataset_id: str
    row_count_before: int
    row_count_after: int
    log: dict
