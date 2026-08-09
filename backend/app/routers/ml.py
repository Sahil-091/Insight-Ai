"""Endpoints for rule-based ML task and model suggestions."""
from typing import Optional
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.database.session import get_db
from app.dependencies import get_current_user, get_owned_dataset
from app.models.user import User
from app.schemas.ml import MLSuggestionsResponse
from app.services import dataset_loader, ml_advisor, profiler

router = APIRouter(prefix="/api/datasets/{dataset_id}/ml", tags=["ml"])


@router.get("/suggestions", response_model=MLSuggestionsResponse)
def get_ml_suggestions(
    dataset_id: UUID,
    target: Optional[str] = Query(None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    dataset = get_owned_dataset(dataset_id, current_user, db)

    df = dataset_loader.load_dataframe_for(dataset)
    column_types = profiler.classify_columns(df)

    try:
        suggestions = ml_advisor.suggest_ml_tasks(df, column_types, target)
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc

    return MLSuggestionsResponse(dataset_id=str(dataset_id), target=target, suggestions=suggestions)
