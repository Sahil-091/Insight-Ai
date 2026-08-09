"""Endpoints for the cleaning report and one-click cleaning."""
import io
from uuid import UUID

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database.session import get_db
from app.dependencies import get_current_user, get_owned_dataset
from app.models.user import User
from app.schemas.cleaning import ApplyCleaningRequest, ApplyCleaningResponse, CleaningReport
from app.services import cleaner, dataset_loader, profiler, storage

router = APIRouter(prefix="/api/datasets/{dataset_id}/cleaning", tags=["cleaning"])


def _to_excel_bytes(df) -> bytes:
    buffer = io.BytesIO()
    df.to_excel(buffer, index=False)
    return buffer.getvalue()


@router.get("/report", response_model=CleaningReport)
def get_cleaning_report(
    dataset_id: UUID, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)
):
    dataset = get_owned_dataset(dataset_id, current_user, db)
    df = dataset_loader.load_dataframe_for(dataset)
    column_types = profiler.classify_columns(df)
    report = cleaner.build_cleaning_report(df, column_types)
    return CleaningReport(dataset_id=str(dataset_id), **report)


@router.post("/apply", response_model=ApplyCleaningResponse)
def apply_cleaning(
    dataset_id: UUID,
    body: ApplyCleaningRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    dataset = get_owned_dataset(dataset_id, current_user, db)
    df = dataset_loader.load_dataframe_for(dataset)
    column_types = profiler.classify_columns(df)
    rows_before = len(df)

    cleaned_df, log = cleaner.apply_cleaning(df, column_types, body.actions)

    # Persist the cleaned version as a fresh file and refresh the cached profile.
    is_excel = dataset.file_type in ("xlsx", "xls")
    raw = _to_excel_bytes(cleaned_df) if is_excel else cleaned_df.to_csv(index=False).encode("utf-8")
    dataset.storage_path = storage.save_file(raw, ".xlsx" if is_excel else ".csv")
    dataset.row_count = len(cleaned_df)

    new_types = profiler.classify_columns(cleaned_df)
    new_summary = profiler.dataset_summary(cleaned_df, new_types)
    new_profile = profiler.column_profile(cleaned_df, new_types)
    dataset.quality_score = profiler.data_quality_score(new_summary, new_profile)
    dataset.profile = {"summary": new_summary, "columns": new_profile, "column_types": new_types}
    dataset.column_count = new_summary["column_count"]

    db.commit()

    return ApplyCleaningResponse(
        dataset_id=str(dataset_id),
        row_count_before=rows_before,
        row_count_after=len(cleaned_df),
        log=log,
    )
