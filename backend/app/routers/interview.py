from fastapi import APIRouter, HTTPException
from fastapi.concurrency import run_in_threadpool
from pydantic import BaseModel, Field

from app.services.gemini_service import AIConfigError, AIServiceError
from app.services.interview_service import evaluate_answer

router = APIRouter(prefix="/api/interview", tags=["Interview"])


class EvaluateRequest(BaseModel):
    question: str = Field(min_length=1, max_length=1000)
    answer: str = Field(default="", max_length=8000)
    role: str = ""
    company: str = ""


@router.post("/evaluate")
async def evaluate(request: EvaluateRequest):
    try:
        return await run_in_threadpool(
            evaluate_answer, request.question, request.answer, request.role, request.company
        )
    except AIConfigError as exc:
        raise HTTPException(503, str(exc))
    except AIServiceError as exc:
        raise HTTPException(502, str(exc))
