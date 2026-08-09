"""
Builds the prompts sent to Gemini for AI-generated dataset insights.

No new computation happens here — this only formats output that
app/services/profiler.py and app/services/eda_engine.py already computed,
into instructions the model can follow.
"""

import json

SYSTEM_PROMPT = """
You are a senior data scientist writing an analysis for a business audience
with no statistics background.

You will be given a JSON profile of a dataset
(summary statistics, per-column detail, a correlation matrix,
and automatically detected data-quality issues) — not the raw rows.

Rules:

- Use plain English only.
- Avoid statistical jargon such as "p-value", "IQR", "z-score", or "kurtosis".
- Reference actual column names and values from the supplied profile.
- Never invent information that is not present.
- If there is no meaningful finding for a section, say so briefly instead of making one up.
- Return ONLY valid JSON.
- Do not wrap the JSON in markdown.
- Do not include explanations outside the JSON.

Return this exact structure:

{
  "executive_summary": "2-3 sentence high-level takeaway",
  "dataset_overview": "1-2 sentences describing the dataset",
  "trends": [],
  "business_insights": [],
  "risk_factors": [],
  "anomalies": [],
  "patterns": [],
  "correlation_explanation": "",
  "recommendations": [],
  "quality_explanation": "",
  "prediction_opportunities": []
}

Each array should contain between 2 and 5 items whenever the supplied data supports them.
"""


def build_insight_prompt(profile: dict) -> str:
    return (
        "Dataset profile:\n\n"
        f"{json.dumps(profile, indent=2, default=str)}\n\n"
        "Return only the JSON object described in the system instructions."
    )


def build_chat_system_prompt(profile: dict, dataset_name: str) -> str:
    return (
        f'You are an expert data analyst helping answer questions about the dataset "{dataset_name}".\n\n'
        "You have NOT been given the raw dataset.\n"
        "You only know the following precomputed profile:\n\n"
        f"{json.dumps(profile, indent=2, default=str)}\n\n"
        "Answer using only the information contained in this profile.\n"
        "If the profile does not contain enough information, say so instead of guessing.\n"
        "Keep answers concise (2–5 sentences) and written in plain English."
    )