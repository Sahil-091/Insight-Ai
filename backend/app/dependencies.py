"""Shared FastAPI dependencies: who's making this request, and do they own
the dataset they're asking about.
"""

from uuid import UUID

from fastapi import Depends, Header, HTTPException
from sqlalchemy.orm import Session

from app.database.session import get_db
from app.models.dataset import Dataset
from app.models.user import User
from app.services import auth


def get_current_user(
    authorization: str = Header(None),
    db: Session = Depends(get_db),
) -> User:

    print("AUTH HEADER:", authorization)

    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(
            status_code=401, detail="Missing or malformed Authorization header."
        )

    token = authorization[len("Bearer ") :].strip()

    try:
        claims = auth.verify_token(token)
        print("TOKEN VERIFIED")
        print(claims)
    except auth.AuthError as exc:
        print("AUTH FAILED:", exc)
        raise HTTPException(status_code=401, detail=str(exc))

    clerk_id = claims["sub"]

    print("LOOKING FOR USER:", clerk_id)

    user = db.query(User).filter(User.clerk_id == clerk_id).first()

    print("USER:", user)

    if not user:
        print("CREATING USER")
        user = User(
            clerk_id=clerk_id,
            email=claims.get("email"),
        )
        db.add(user)
        db.commit()
        db.refresh(user)

    return user


def get_owned_dataset(dataset_id: UUID, current_user: User, db: Session) -> Dataset:
    """Looks up a dataset AND checks ownership in one query, so a request for
    someone else's dataset gets the same 404 as a nonexistent one -- it
    should never be possible to tell the two cases apart from the outside."""
    dataset = (
        db.query(Dataset)
        .filter(Dataset.id == dataset_id, Dataset.user_id == current_user.id)
        .first()
    )
    if not dataset:
        raise HTTPException(status_code=404, detail="Dataset not found")
    return dataset
