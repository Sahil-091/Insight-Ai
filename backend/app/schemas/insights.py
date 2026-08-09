"""Pydantic schemas for AI-generated insights."""
from datetime import datetime

from pydantic import BaseModel


class AIInsights(BaseModel):
    executive_summary: str
    dataset_overview: str
    trends: list[str]
    business_insights: list[str]
    risk_factors: list[str]
    anomalies: list[str]
    patterns: list[str]
    correlation_explanation: str
    recommendations: list[str]
    quality_explanation: str
    prediction_opportunities: list[str]


class InsightsResponse(BaseModel):
    dataset_id: str
    insights: AIInsights
    generated_at: datetime
    cached: bool
