from app.services.skills import normalize_skill


def verify_skills(resume_skills, analyzer_results):
    """Cross-check resume skills against what public GitHub repositories show."""
    github_skills = set()

    for result in analyzer_results or []:
        if not result.accessible or result.platform != "github":
            continue
        repository_analysis = result.facts.get("repository_analysis", {})
        github_skills.update(
            normalize_skill(s) for s in repository_analysis.get("detected_skills", [])
        )

    verification = {}
    for skill in resume_skills or []:
        verified = normalize_skill(skill) in github_skills
        verification[skill] = {
            "verified": verified,
            "confidence": 95 if verified else 60,
            "sources": ["Resume"] + (["GitHub"] if verified else []),
        }
    return verification
