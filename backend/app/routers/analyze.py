from fastapi import APIRouter, File, Form, HTTPException, UploadFile
from fastapi.concurrency import run_in_threadpool

from app.services.analysis_service import InvalidResumeError, analyze_candidate
from app.services.gemini_service import AIConfigError, AIServiceError
from app.services.parser import ResumeReadError, read_pdf, read_upload

router = APIRouter(prefix="/api/analyze", tags=["Resume Analysis"])


def _run(data: bytes, target_role: str, company: str, job_description: str) -> dict:
    text, links = read_pdf(data)
    return analyze_candidate(
        resume_text=text,
        target_role=target_role.strip(),
        company=company.strip(),
        job_description=job_description.strip(),
        pdf_links=links,
    )


@router.post("")
@router.post("/", include_in_schema=False)
async def analyze_resume(
    file: UploadFile = File(...),
    target_role: str = Form(...),
    company: str = Form(""),
    job_description: str = Form(""),
):
    if not target_role.strip():
        raise HTTPException(400, "Target role is required.")

    data = await read_upload(file)

    try:
        return await run_in_threadpool(_run, data, target_role, company, job_description)
    except (ResumeReadError, InvalidResumeError) as exc:
        raise HTTPException(422, str(exc))
    except AIConfigError as exc:
        raise HTTPException(503, str(exc))
    except AIServiceError as exc:
        raise HTTPException(502, str(exc))
