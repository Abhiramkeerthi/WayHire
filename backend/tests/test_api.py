"""End-to-end API tests with the AI provider and the network mocked out."""
from io import BytesIO

import pytest
from fastapi.testclient import TestClient
from reportlab.lib.pagesizes import A4
from reportlab.pdfgen import canvas

from app.main import app
from app.services import analysis_service, gemini_service, interview_service
from app.services.analyzers import github as github_analyzer
from app.services.extraction_service import extract_links
from app.services.job_match_engine import JobMatchEngine
from app.services.github_repository_service import detect_frameworks
from app.services.analyzers.github import github_username

client = TestClient(app)

RESUME_TEXT = [
    "Jane Doe - jane@example.com - +91 98765 43210",
    "Skills: Python, React, SQL, Git, FastAPI",
    "Projects: WayHire - career readiness app built with FastAPI and React.",
    "Education: B.E. Information Science, BMSIT, 2027",
    "Experience: Intern at Acme Corp (2025) building internal dashboards for the sales team.",
]


def make_pdf(lines=RESUME_TEXT, link=None) -> bytes:
    buf = BytesIO()
    c = canvas.Canvas(buf, pagesize=A4)
    y = 800
    for line in lines:
        c.drawString(50, y, line)
        y -= 20
    if link:
        c.drawString(50, y, "GitHub")
        c.linkURL(link, (50, y - 2, 100, y + 12))
    c.save()
    return buf.getvalue()


FAKE_RESUME = {
    "name": "Jane Doe", "email": "jane@example.com", "phone": "+91 98765 43210",
    "github": "", "linkedin": "", "portfolio": "", "leetcode": "", "kaggle": "",
    "skills": ["Python", "React", "SQL", "Git", "FastAPI"],
    "projects": ["WayHire - career readiness app"],
    "experience": ["Intern, Acme Corp (2025)"],
    "education": ["B.E. ISE, BMSIT"],
    "certifications": [], "links": [],
}
FAKE_REQUIREMENTS = {"required_skills": ["Python", "Docker", "REST APIs", "SQL"]}
FAKE_MASTER = {
    "summary": "Promising candidate.",
    "ats": {"overall_score": 70, "formatting": 80, "content": 60, "skills": 70,
            "projects": 65, "strengths": ["Good projects"], "weaknesses": ["No Docker"]},
    "recommendations": [{"title": "Learn Docker", "reason": "Required", "priority": "high", "impact": 80}],
    "interview_questions": ["Tell me about yourself.", {"question": "Explain REST.", "category": "Technical"}],
    "priority_skills": [{"skill": "Docker", "priority": "High"}],
    "weekly_plan": [],
    "recommended_roles": ["Backend Intern"],
    "career_advice": "Keep building.",
    "next_goal": "Learn Docker",
}


@pytest.fixture
def mock_ai(monkeypatch):
    calls = []

    def fake(prompt_name, data):
        calls.append(prompt_name)
        return {
            "resume_parser_prompt.txt": FAKE_RESUME,
            "job_requirements_prompt.txt": FAKE_REQUIREMENTS,
            "master_analysis_prompt.txt": FAKE_MASTER,
            "interview_evaluation_prompt.txt": {
                "communication": 80, "confidence": 70, "technical_accuracy": 75,
                "structure": 72, "feedback": "Solid.", "strengths": ["Clear"], "improvements": ["Add numbers"],
            },
        }[prompt_name]

    for module in (analysis_service, interview_service):
        monkeypatch.setattr(module, "ask_gemini", fake, raising=False)
    from app.services import resume_service
    monkeypatch.setattr(resume_service, "ask_gemini", fake)
    monkeypatch.setattr(github_analyzer, "get_json", lambda *a, **k: None)
    return calls


def post_analyze(pdf, **form):
    data = {"target_role": "Backend Developer", "company": "", "job_description": ""}
    data.update(form)
    return client.post("/api/analyze", files={"file": ("resume.pdf", pdf, "application/pdf")}, data=data)


def test_health():
    assert client.get("/health").json()["status"] == "healthy"


def test_analyze_happy_path(mock_ai):
    response = post_analyze(make_pdf())
    assert response.status_code == 200, response.text
    body = response.json()

    assert body["job_match"]["matched_skills"] == ["Python", "SQL"]
    assert body["job_match"]["missing_skills"] == ["Docker", "REST APIs"]
    assert body["scores"]["job_match"] == 50
    assert 0 <= body["scores"]["overall"] <= 100
    assert [b["title"] for b in body["scores"]["breakdown"]][:2] == ["Formatting", "Keywords"]
    assert body["roadmap"]["priority_skills"][0]["skill"] == "Docker"
    assert len(body["roadmap"]["weekly_plan"]) == 4  # defaults when the AI gives none
    assert body["interview_questions"][0]["question"] == "Tell me about yourself."
    assert body["recommendations"][0]["priority"] == "High"  # normalised
    assert body["candidate"]["identity"]["name"] == "Jane Doe"


def test_no_requirements_is_not_a_fake_100(mock_ai, monkeypatch):
    monkeypatch.setitem(FAKE_REQUIREMENTS, "required_skills", [])
    body = post_analyze(make_pdf()).json()
    assert body["job_match"]["has_requirements"] is False
    assert body["scores"]["job_match"] is None
    monkeypatch.setitem(FAKE_REQUIREMENTS, "required_skills", ["Python", "Docker", "REST APIs", "SQL"])


def test_pdf_hyperlinks_are_discovered(mock_ai):
    seen = {}
    original = analysis_service.analyze_links
    analysis_service.analyze_links = lambda links: seen.setdefault("links", links) and []
    try:
        post_analyze(make_pdf(link="https://github.com/janedoe"))
    finally:
        analysis_service.analyze_links = original
    assert "https://github.com/janedoe" in seen["links"]


def test_rejects_non_pdf():
    r = client.post("/api/analyze", files={"file": ("a.txt", b"hello", "text/plain")},
                    data={"target_role": "x"})
    assert r.status_code == 400


def test_rejects_fake_pdf():
    r = client.post("/api/analyze", files={"file": ("a.pdf", b"not a pdf", "application/pdf")},
                    data={"target_role": "x"})
    assert r.status_code == 400


def test_rejects_unreadable_pdf(mock_ai):
    r = post_analyze(make_pdf(lines=["hi"]))
    assert r.status_code == 422


def test_missing_api_key_is_a_clear_503(monkeypatch):
    monkeypatch.setattr(gemini_service.settings, "GEMINI_API_KEY", "")
    r = post_analyze(make_pdf())
    assert r.status_code == 503
    assert "GEMINI_API_KEY" in r.json()["detail"]


def test_interview_evaluate(mock_ai):
    r = client.post("/api/interview/evaluate", json={
        "question": "Tell me about yourself", "answer": "I am a final year student who builds web apps.",
        "role": "Backend Developer", "company": ""})
    assert r.status_code == 200
    assert r.json()["overall"] == round((80 + 70 + 75 + 72) / 4)


def test_interview_short_answer_scores_zero_without_ai():
    r = client.post("/api/interview/evaluate", json={"question": "Q", "answer": "idk"})
    assert r.json()["overall"] == 0


def test_pdf_report(mock_ai):
    report = post_analyze(make_pdf()).json()
    r = client.post("/api/report/pdf", json={"report": report, "interview": {"overall": 77, "answers": []}})
    assert r.status_code == 200
    assert r.content.startswith(b"%PDF")


def test_units():
    assert github_username("https://github.com/janedoe/some-repo") == "janedoe"
    assert github_username("https://github.com/orgs/x") is None
    assert github_username("https://evilgithub.com/x") is None
    assert extract_links("see https://x.dev/a, and www.y.me.", []) == ["https://x.dev/a", "https://www.y.me"]
    assert detect_frameworks([{"name": "context-menu", "description": "", "topics": []}]) == {}
    assert "React" in detect_frameworks([{"name": "react-todo", "description": "", "topics": []}])
    match = JobMatchEngine().calculate(["JS", "ReactJS"], ["javascript", "React", "Docker"])
    assert match["score"] == 67
