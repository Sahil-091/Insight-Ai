"""SQLAlchemy model for an authenticated user.

One row per Clerk user, created lazily the first time we see a valid token
for a given clerk_id (see app/dependencies.py) -- there's no separate
"register" endpoint, since Clerk owns the actual signup flow.
"""
import uuid
from datetime import datetime, timezone

from sqlalchemy import Column, DateTime, String
from sqlalchemy.dialects.postgresql import UUID

from app.database.base import Base


class User(Base):
    __tablename__ = "users"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    clerk_id = Column(String, unique=True, nullable=False, index=True)
    email = Column(String, nullable=True)
    plan = Column(String, default="free")  # free | pro | enterprise
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))
