"""Endpoints for exploratory data analysis."""
from typing import Optional
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.database.session import get_db
from app.dependencies import get_current_user, get_owned_dataset
from app.models.user import User
from app.schemas.dataset import DatasetSummary
from app.schemas.eda import (
    BoxplotResponse,
    CategoricalBreakdown,
    CorrelationMatrix,
    DistributionResponse,
    FeatureImportanceResponse,
    ScatterResponse,
    ViolinResponse,
)
from app.services import dataset_loader, eda_engine, profiler
from app.utils.validators import ensure_column_exists

router = APIRouter(prefix="/api/datasets/{dataset_id}/eda", tags=["eda"])


@router.get("/summary", response_model=DatasetSummary)
def get_summary(dataset_id: UUID, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    dataset = get_owned_dataset(dataset_id, current_user, db)
    df = dataset_loader.load_dataframe_for(dataset)
    column_types = profiler.classify_columns(df)
    return profiler.dataset_summary(df, column_types)


@router.get("/correlation", response_model=CorrelationMatrix)
def get_correlation(dataset_id: UUID, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    dataset = get_owned_dataset(dataset_id, current_user, db)
    df = dataset_loader.load_dataframe_for(dataset)
    column_types = profiler.classify_columns(df)
    matrix = eda_engine.correlation_matrix(df, column_types["numerical"])
    strong = eda_engine.strong_correlations(matrix)
    return CorrelationMatrix(**matrix, strong_pairs=strong)


@router.get("/distribution/{column}", response_model=DistributionResponse)
def get_distribution(
    dataset_id: UUID,
    column: str,
    bins: int = Query(10, ge=5, le=50),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    dataset = get_owned_dataset(dataset_id, current_user, db)
    df = dataset_loader.load_dataframe_for(dataset)
    try:
        ensure_column_exists(df, column)
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    return eda_engine.distribution(df, column, bins)


@router.get("/categorical/{column}", response_model=CategoricalBreakdown)
def get_categorical_breakdown(
    dataset_id: UUID, column: str, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)
):
    dataset = get_owned_dataset(dataset_id, current_user, db)
    df = dataset_loader.load_dataframe_for(dataset)
    try:
        ensure_column_exists(df, column)
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    return eda_engine.categorical_breakdown(df, column)


@router.get("/feature-importance", response_model=FeatureImportanceResponse)
def get_feature_importance(
    dataset_id: UUID,
    target: str = Query(...),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    dataset = get_owned_dataset(dataset_id, current_user, db)
    df = dataset_loader.load_dataframe_for(dataset)
    column_types = profiler.classify_columns(df)
    importances = eda_engine.feature_importance_proxy(df, target, column_types["numerical"])
    return FeatureImportanceResponse(target=target, importances=importances)


@router.get("/boxplot/{column}", response_model=BoxplotResponse)
def get_boxplot(dataset_id: UUID, column: str, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    dataset = get_owned_dataset(dataset_id, current_user, db)
    df = dataset_loader.load_dataframe_for(dataset)
    try:
        ensure_column_exists(df, column)
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    return eda_engine.boxplot_stats(df, column)


@router.get("/scatter", response_model=ScatterResponse)
def get_scatter(
    dataset_id: UUID,
    x: str = Query(...),
    y: str = Query(...),
    max_points: int = Query(500, ge=50, le=2000),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    dataset = get_owned_dataset(dataset_id, current_user, db)
    df = dataset_loader.load_dataframe_for(dataset)
    try:
        ensure_column_exists(df, x)
        ensure_column_exists(df, y)
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    return eda_engine.scatter_data(df, x, y, max_points)


@router.get("/violin/{column}", response_model=ViolinResponse)
def get_violin(
    dataset_id: UUID,
    column: str,
    group_by: Optional[str] = Query(None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    dataset = get_owned_dataset(dataset_id, current_user, db)
    df = dataset_loader.load_dataframe_for(dataset)
    try:
        ensure_column_exists(df, column)
        if group_by:
            ensure_column_exists(df, group_by)
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    return eda_engine.violin_data(df, column, group_by)
