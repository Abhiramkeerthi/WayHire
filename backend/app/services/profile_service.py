from app.models.candidate_profile import CandidateProfile


def _as_list(value):
    if isinstance(value, list):
        return value
    if value in (None, ""):
        return []
    return [value]


def build_candidate_profile(resume: dict) -> CandidateProfile:
    """Turn the AI-parsed resume dict into a CandidateProfile (tolerates missing keys)."""
    skills = [s for s in _as_list(resume.get("skills")) if isinstance(s, str) and s.strip()]

    return CandidateProfile(
        identity={
            "name": resume.get("name"),
            "email": resume.get("email"),
            "phone": resume.get("phone"),
        },
        online_presence={
            key: resume.get(key)
            for key in ("github", "linkedin", "leetcode", "portfolio", "kaggle")
        },
        resume={
            "skills": skills,
            "projects": _as_list(resume.get("projects")),
            "experience": _as_list(resume.get("experience")),
            "education": _as_list(resume.get("education")),
            "certifications": _as_list(resume.get("certifications")),
            "email": resume.get("email"),
            "phone": resume.get("phone"),
            "github": resume.get("github"),
            "linkedin": resume.get("linkedin"),
        },
        links=[l for l in _as_list(resume.get("links")) if isinstance(l, str)],
    )
