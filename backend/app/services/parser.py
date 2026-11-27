"""PDF handling: safe upload storage, text extraction and hyperlink extraction."""
import pymupdf  # PyMuPDF
from fastapi import HTTPException, UploadFile

from app.config.settings import settings


class ResumeReadError(Exception):
    """Raised when a PDF cannot be read."""


async def read_upload(file: UploadFile) -> bytes:
    """Validate and read the uploaded resume into memory."""
    filename = (file.filename or "").lower()
    if not filename.endswith(".pdf"):
        raise HTTPException(400, "Only PDF resumes are currently supported.")

    limit = settings.MAX_UPLOAD_MB * 1024 * 1024
    data = await file.read(limit + 1)

    if len(data) > limit:
        raise HTTPException(413, f"Resume is larger than {settings.MAX_UPLOAD_MB} MB.")
    if not data.startswith(b"%PDF"):
        raise HTTPException(400, "The uploaded file is not a valid PDF.")
    return data


def read_pdf(data: bytes) -> tuple[str, list[str]]:
    """Return (text, hyperlinks) for a PDF given as bytes."""
    try:
        document = pymupdf.open(stream=data, filetype="pdf")
    except Exception as exc:  # corrupt / unsupported file
        raise ResumeReadError("The PDF could not be opened.") from exc

    try:
        if document.needs_pass:
            raise ResumeReadError("The PDF is password protected.")

        text_parts: list[str] = []
        links: list[str] = []

        for page in document:
            text_parts.append(page.get_text())
            for link in page.get_links():
                uri = link.get("uri")
                if uri:
                    links.append(uri)
    finally:
        document.close()

    return "\n".join(text_parts), links
