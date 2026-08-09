"""Chat-with-your-dataset endpoint."""
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database.session import get_db
from app.dependencies import get_current_user, get_owned_dataset
from app.models.user import User
from app.schemas.chat import ChatRequest, ChatResponse
from app.services import ai_client, insight_prompts

router = APIRouter(prefix="/api/datasets/{dataset_id}/chat", tags=["chat"])


@router.post("", response_model=ChatResponse)
def send_message(
    dataset_id: UUID,
    body: ChatRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    dataset = get_owned_dataset(dataset_id, current_user, db)
    if not dataset.profile:
        raise HTTPException(status_code=409, detail="Dataset hasn't been profiled yet.")

    system_prompt = insight_prompts.build_chat_system_prompt(dataset.profile, dataset.filename)
    conversation = [{"role": m.role, "content": m.content} for m in body.messages]

    try:
        reply = ai_client.chat(system_prompt, conversation)
    except RuntimeError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc

    return ChatResponse(reply=reply)
