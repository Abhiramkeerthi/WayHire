from app.services.extraction_service import extract_email, extract_phone


def validate_resume(text: str):
    errors, warnings = [], []

    if not text or len(text.strip()) < 100:
        errors.append("Resume contains insufficient readable text (is it a scanned image?).")

    if not extract_email(text):
        warnings.append("No email address detected.")

    if not extract_phone(text):
        warnings.append("No phone number detected.")

    return {"valid": not errors, "errors": errors, "warnings": warnings}
