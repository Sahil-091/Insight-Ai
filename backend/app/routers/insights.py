"""AI-generated insight endpoints."""
from datetime import datetime, timezone
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.database.session import get_db
from app.dependencies import get_current_user, get_owned_dataset
from app.models.user import User
from app.schemas.insights import AIInsights, InsightsResponse
from app.services import ai_client, dataset_loader, eda_engine, insight_prompts

router = APIRouter(prefix="/api/datasets/{dataset_id}/insights", tags=["insights"])


@router.get("", response_model=InsightsResponse)
def get_insights(
    dataset_id: UUID,
    refresh: bool = Query(False),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    dataset = get_owned_dataset(dataset_id, current_user, db)

    if dataset.insights and not refresh:
        return InsightsResponse(
            dataset_id=str(dataset_id),
            insights=AIInsights(**dataset.insights),
            generated_at=dataset.insights_generated_at,
            cached=True,
        )

    if not dataset.profile:
        raise HTTPException(status_code=409, detail="Dataset hasn't been profiled yet.")

    df = dataset_loader.load_dataframe_for(dataset)
    column_types = dataset.profile["column_types"]
    corr = eda_engine.correlation_matrix(df, column_types["numerical"])
    strong = eda_engine.strong_correlations(corr)

    full_profile = {**dataset.profile, "correlation": corr, "strong_correlations": strong}
    prompt = insight_prompts.build_insight_prompt(full_profile)

    try:
        raw = ai_client.generate_json(insight_prompts.SYSTEM_PROMPT, prompt)
    except (RuntimeError, ValueError) as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc

    insights = AIInsights(**raw)
    dataset.insights = insights.model_dump()
    dataset.insights_generated_at = datetime.now(timezone.utc)
    db.commit()

    return InsightsResponse(
        dataset_id=str(dataset_id),
        insights=insights,
        generated_at=dataset.insights_generated_at,
        cached=False,
    )
