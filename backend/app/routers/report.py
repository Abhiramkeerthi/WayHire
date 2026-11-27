from typing import Any

from fastapi import APIRouter, HTTPException
from fastapi.responses import Response
from pydantic import BaseModel

from app.services.pdf_service import build_report_pdf

router = APIRouter(prefix="/api/report", tags=["Report"])


class ReportRequest(BaseModel):
    report: dict[str, Any]
    interview: dict[str, Any] | None = None


@router.post("/pdf")
def download_pdf(request: ReportRequest):
    if not request.report:
        raise HTTPException(400, "Report data is required.")

    pdf = build_report_pdf(request.report, request.interview)
    return Response(
        content=pdf,
        media_type="application/pdf",
        headers={"Content-Disposition": 'attachment; filename="wayhire-report.pdf"'},
    )
