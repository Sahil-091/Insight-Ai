"""SQLAlchemy model representing an uploaded dataset."""
import uuid
from datetime import datetime, timezone

from sqlalchemy import JSON, Column, DateTime, Float, ForeignKey, Integer, String
from sqlalchemy.dialects.postgresql import UUID

from app.database.base import Base


class Dataset(Base):
    __tablename__ = "datasets"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=False, index=True)
    filename = Column(String, nullable=False)
    file_type = Column(String, nullable=False)  # csv | xlsx | xls | zip
    size_bytes = Column(Integer, nullable=False)
    row_count = Column(Integer, nullable=True)
    column_count = Column(Integer, nullable=True)
    quality_score = Column(Float, nullable=True)
    status = Column(String, default="ready")  # ready | processing | failed
    profile = Column(JSON, nullable=True)  # cached {summary, columns, column_types}
    insights = Column(JSON, nullable=True)  # cached AI-generated insights (Phase 4)
    insights_generated_at = Column(DateTime, nullable=True)
    storage_path = Column(String, nullable=False)
    uploaded_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))
