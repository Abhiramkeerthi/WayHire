from fastapi import APIRouter, Header, HTTPException
from pydantic import BaseModel, Field

from app.routers.auth import bearer
from app.services import auth_service
from app.services.auth_service import EMAIL_RE
from app.services.db import connect

router = APIRouter(prefix="/api/support", tags=["Support"])

TOPICS = {"question", "bug", "feedback", "account", "other"}


class SupportRequest(BaseModel):
    name: str = Field(max_length=80)
    email: str = Field(max_length=200)
    topic: str = "question"
    message: str = Field(max_length=4000)


@router.post("", status_code=201)
def send_message(body: SupportRequest, authorization: str | None = Header(default=None)):
    name, email, message = body.name.strip(), body.email.strip().lower(), body.message.strip()
    if len(name) < 2:
        raise HTTPException(400, "Please enter your name.")
    if not EMAIL_RE.match(email):
        raise HTTPException(400, "Please enter a valid email address so we can reply.")
    if len(message) < 10:
        raise HTTPException(400, "Please describe your question in at least a few words.")
    topic = body.topic if body.topic in TOPICS else "other"

    user = auth_service.user_from_token(bearer(authorization))
    with connect() as conn:
        cursor = conn.execute(
            "INSERT INTO support_messages (user_id, name, email, topic, message) VALUES (?,?,?,?,?)",
            (user["id"] if user else None, name, email, topic, message),
        )
    return {"ok": True, "ticket": cursor.lastrowid}
