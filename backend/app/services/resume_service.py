from app.services.gemini_service import ask_gemini


def build_resume_object(resume_text: str) -> dict:
    parsed = ask_gemini("resume_parser_prompt.txt", resume_text[:30000])
    return parsed if isinstance(parsed, dict) else {}


def extract_job_requirements(target_role: str, company: str, job_description: str) -> dict:
    """Ask the AI which skills the target role / job description demands."""
    import json

    payload = json.dumps(
        {
            "target_role": target_role,
            "company": company,
            "job_description": (job_description or "")[:8000],
        }
    )
    parsed = ask_gemini("job_requirements_prompt.txt", payload)
    return parsed if isinstance(parsed, dict) else {}
