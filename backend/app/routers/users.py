"""Endpoints for managing the signed-in user's own account."""
from pathlib import Path

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database.session import get_db
from app.dependencies import get_current_user
from app.models.dataset import Dataset
from app.models.user import User

router = APIRouter(prefix="/api/users", tags=["users"])


@router.delete("/me")
def delete_account(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    """Deletes the signed-in user's account and every dataset they own,
    including the underlying stored files. This does NOT delete the user
    from Clerk -- Clerk remains the source of truth for the account itself;
    this only removes this app's local data for them. If you want deleting
    here to also delete the Clerk user, call Clerk's Backend API
    (DELETE /v1/users/{user_id}) with your secret key after this succeeds.
    """
    datasets = db.query(Dataset).filter(Dataset.user_id == current_user.id).all()
    for dataset in datasets:
        Path(dataset.storage_path).unlink(missing_ok=True)
        db.delete(dataset)

    db.delete(current_user)
    db.commit()

    return {"status": "deleted", "datasets_removed": len(datasets)}
