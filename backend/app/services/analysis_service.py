"""Orchestrates the full resume analysis pipeline."""
import json
from concurrent.futures import ThreadPoolExecutor

from app.models.master_report import MasterReport
from app.schemas.master_analysis import parse_master_analysis
from app.services.ats_engine import ATSEngine
from app.services.evidence.engine import EvidenceEngine
from app.services.extraction_service import extract_basic_information
from app.services.gemini_service import ask_gemini
from app.services.interview_service import DEFAULT_QUESTIONS
from app.services.job_match_engine import JobMatchEngine
from app.services.link_router import analyze_links
from app.services.profile_service import build_candidate_profile
from app.services.resume_improvement_engine import ResumeImprovementEngine
from app.services.resume_service import build_resume_object, extract_job_requirements
from app.services.roadmap_service import build_roadmap
from app.services.rule_engine import run_rules
from app.services.scoring_service import calculate_score, evidence_score
from app.services.skill_verification_service import verify_skills
from app.services.validation_service import validate_resume

LABELS = [
    ("formatting", "Formatting"),
    ("keywords", "Keywords"),
    ("projects", "Projects"),
    ("skills", "Skills"),
    ("content", "Experience & Content"),
]


class InvalidResumeError(Exception):
    pass


def _blend(a: int, b: int) -> int:
    return round((a + b) / 2)


def analyze_candidate(
    resume_text: str,
    target_role: str,
    company: str = "",
    job_description: str = "",
    pdf_links: list[str] | None = None,
) -> dict:
    validation = validate_resume(resume_text)
    if not validation["valid"]:
        raise InvalidResumeError(" ".join(validation["errors"]))

    # The two independent AI calls run in parallel.
    with ThreadPoolExecutor(max_workers=2) as pool:
        resume_future = pool.submit(build_resume_object, resume_text)
        required_future = pool.submit(
            extract_job_requirements, target_role, company, job_description
        )
        resume_data = resume_future.result()
        requirements = required_future.result()

    profile = build_candidate_profile(resume_data)

    basic = extract_basic_information(resume_text, extra_links=pdf_links)
    # Regex / hyperlink discovered profile links fill gaps in the AI parse.
    for platform in ("github", "linkedin", "leetcode", "kaggle", "portfolio"):
        if not profile.online_presence.get(platform) and basic["profiles"].get(platform):
            profile.online_presence[platform] = basic["profiles"][platform]
            if platform in profile.resume:
                profile.resume[platform] = basic["profiles"][platform]
    if not profile.identity.get("email"):
        profile.identity["email"] = basic["email"]
    if not profile.identity.get("phone"):
        profile.identity["phone"] = basic["phone"]
    profile.links = list(dict.fromkeys(profile.links + basic["links"]))

    link_results = analyze_links(profile.links)
    evidence = EvidenceEngine().build(link_results)

    skills = profile.resume["skills"]
    verification = verify_skills(skills, link_results)

    ats_rules = ATSEngine().calculate(profile, validation)
    rules = run_rules(profile.resume, ats_rules)

    required = requirements.get("required_skills") or []
    job_match = JobMatchEngine().calculate(skills, required)

    improvements = ResumeImprovementEngine().generate(ats_rules, validation, job_match)

    ai_payload = {
        "candidate": profile.model_dump(),
        "target_role": target_role,
        "company": company,
        "job_description": (job_description or "")[:6000],
        "validation": validation,
        "deterministic_ats": ats_rules,
        "job_match": job_match,
        "skill_verification": verification,
        "evidence": evidence,
        "links": [r.model_dump() for r in link_results],
        "improvements": improvements,
    }
    analysis = parse_master_analysis(
        ask_gemini("master_analysis_prompt.txt", json.dumps(ai_payload, indent=2, default=str))
    )

    # ---- scores -------------------------------------------------------------
    ev_score = evidence_score(verification, link_results)
    ats_final = calculate_score(rules["rule_score"], analysis.ats.overall_score, ev_score)

    det, ai = ats_rules["breakdown"], analysis.ats
    keyword_score = job_match["score"] if job_match["has_requirements"] else None
    breakdown_values = {
        "formatting": _blend(det["formatting"], ai.formatting),
        "keywords": keyword_score,
        "projects": _blend(det["projects"], ai.projects),
        "skills": _blend(det["skills"], ai.skills),
        "content": _blend(det["content"], ai.content),
    }
    breakdown = [
        {"title": label, "score": breakdown_values[key]}
        for key, label in LABELS
        if breakdown_values[key] is not None
    ]

    overall = (
        round(ats_final * 0.5 + job_match["score"] * 0.5)
        if job_match["has_requirements"]
        else ats_final
    )

    suggestions = [r.title + (f": {r.reason}" if r.reason else "") for r in analysis.recommendations if r.title]
    suggestions = suggestions or [i["issue"] for i in improvements[:5]]

    report = MasterReport(
        candidate=profile.model_dump(),
        target={"role": target_role, "company": company, "used_job_description": bool(job_description.strip())},
        validation=validation,
        scores={
            "overall": overall,
            "ats": ats_final,
            "job_match": job_match["score"] if job_match["has_requirements"] else None,
            "rules": rules["rule_score"],
            "ai": analysis.ats.overall_score,
            "evidence": ev_score,
            "breakdown": breakdown,
        },
        ats={
            "strengths": analysis.ats.strengths,
            "weaknesses": analysis.ats.weaknesses,
            "warnings": ats_rules["warnings"] + rules["warnings"],
        },
        job_match=job_match,
        skill_verification=verification,
        evidence=evidence,
        link_analysis=[r.model_dump() for r in link_results],
        summary=analysis.summary,
        suggestions=suggestions,
        recommendations=[r.model_dump() for r in analysis.recommendations],
        roadmap=build_roadmap(analysis, job_match["missing_skills"]),
        interview_questions=(
            [q.model_dump() for q in analysis.interview_questions] or DEFAULT_QUESTIONS
        ),
        career_advice={
            "text": analysis.career_advice,
            "recommended_roles": analysis.recommended_roles,
            "next_goal": analysis.next_goal,
        },
    )
    return report.model_dump()
