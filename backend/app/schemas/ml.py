"""Pydantic schemas for rule-based ML suggestions."""
from typing import Optional

from pydantic import BaseModel


class MLSuggestion(BaseModel):
    task: str
    confidence: str
    target: Optional[str] = None
    reason: str
    algorithms: list[str]


class MLSuggestionsResponse(BaseModel):
    dataset_id: str
    target: Optional[str] = None
    suggestions: list[MLSuggestion]
