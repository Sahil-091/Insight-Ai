"""Endpoints for uploading and listing datasets."""

from uuid import UUID

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile
from sqlalchemy.orm import Session

from app.database.session import get_db
from app.dependencies import get_current_user, get_owned_dataset
from app.models.dataset import Dataset
from app.models.user import User
from app.schemas.dataset import ColumnProfile, DatasetOut, UploadResponse
from app.services import file_loader, profiler, storage

router = APIRouter(prefix="/api/datasets", tags=["datasets"])


@router.post("/upload", response_model=UploadResponse)
async def upload_dataset(
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    raw = await file.read()

    try:
        ext = file_loader.validate_file(file.filename, len(raw))
    except file_loader.UnsupportedFileError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except file_loader.FileTooLargeError as exc:
        raise HTTPException(status_code=413, detail=str(exc)) from exc

    try:
        df = file_loader.load_dataframe(raw, ext)
    except Exception as exc:  # noqa: BLE001 - surface any parse failure as a 422
        raise HTTPException(
            status_code=422, detail=f"Could not parse file: {exc}"
        ) from exc

    column_types = profiler.classify_columns(df)
    summary = profiler.dataset_summary(df, column_types)
    columns = profiler.column_profile(df, column_types)
    quality = profiler.data_quality_score(summary, columns)

    storage_path = storage.save_file(raw, ext)

    dataset = Dataset(
        user_id=current_user.id,
        filename=file.filename,
        file_type=ext.lstrip("."),
        size_bytes=len(raw),
        row_count=summary["row_count"],
        column_count=summary["column_count"],
        quality_score=quality,
        status="ready",
        profile={"summary": summary, "columns": columns, "column_types": column_types},
        storage_path=storage_path,
    )
    db.add(dataset)
    db.commit()
    db.refresh(dataset)

    return UploadResponse(
        dataset=dataset, summary=summary, columns=columns, quality_score=quality
    )


@router.get("", response_model=list[DatasetOut])
def list_datasets(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    print("INSIDE list_datasets")

    datasets = (
        db.query(Dataset)
        .filter(Dataset.user_id == current_user.id)
        .order_by(Dataset.uploaded_at.desc())
        .all()
    )

    print("DATASETS:", datasets)

    return datasets


@router.get("/{dataset_id}", response_model=DatasetOut)
def get_dataset(
    dataset_id: UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return get_owned_dataset(dataset_id, current_user, db)


@router.get("/{dataset_id}/columns", response_model=list[ColumnProfile])
def get_dataset_columns(
    dataset_id: UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Returns the cached per-column profile from upload time -- the same
    data UploadResponse.columns carried, for datasets fetched later instead
    of just-uploaded (e.g. the ML Suggestions tab's target-column picker)."""
    dataset = get_owned_dataset(dataset_id, current_user, db)
    if not dataset.profile:
        raise HTTPException(status_code=409, detail="Dataset hasn't been profiled yet.")
    return dataset.profile["columns"]
