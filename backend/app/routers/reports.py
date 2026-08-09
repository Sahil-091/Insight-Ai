"""PDF report generation and download."""
from uuid import UUID

from fastapi import APIRouter, Depends
from fastapi.responses import Response
from sqlalchemy.orm import Session

from app.database.session import get_db
from app.dependencies import get_current_user, get_owned_dataset
from app.models.user import User
from app.services import cleaner, dataset_loader, eda_engine, ml_advisor, profiler, report_generator

router = APIRouter(prefix="/api/datasets/{dataset_id}/report", tags=["reports"])


@router.get("")
def download_report(dataset_id: UUID, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    dataset = get_owned_dataset(dataset_id, current_user, db)
    df = dataset_loader.load_dataframe_for(dataset)
    column_types = profiler.classify_columns(df)

    summary = profiler.dataset_summary(df, column_types)
    cleaning_report = cleaner.build_cleaning_report(df, column_types)
    correlation = eda_engine.correlation_matrix(df, column_types["numerical"])
    ml_suggestions = ml_advisor.suggest_ml_tasks(df, column_types)

    pdf_bytes = report_generator.build_report_pdf(
        dataset_name=dataset.filename,
        summary=summary,
        cleaning_report=cleaning_report,
        correlation=correlation,
        insights=dataset.insights,
        ml_suggestions=ml_suggestions,
    )

    safe_name = dataset.filename.rsplit(".", 1)[0]
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="{safe_name}_report.pdf"'},
    )
