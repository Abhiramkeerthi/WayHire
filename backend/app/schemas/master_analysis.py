"""Lenient models for the AI report: bad / missing fields fall back to safe defaults."""
from typing import Any

from pydantic import BaseModel, Field, field_validator


def _score(value: Any) -> int:
    try:
        return max(0, min(100, int(round(float(value)))))
    except (TypeError, ValueError):
        return 0


def _strings(value: Any) -> list[str]:
    if isinstance(value, str):
        value = [value]
    if not isinstance(value, list):
        return []
    return [str(v).strip() for v in value if str(v).strip()]


def _priority(value: Any) -> str:
    text = str(value or "").strip().capitalize()
    return text if text in {"High", "Medium", "Low"} else "Medium"


class ATS(BaseModel):
    overall_score: int = 0
    formatting: int = 0
    content: int = 0
    skills: int = 0
    projects: int = 0
    strengths: list[str] = Field(default_factory=list)
    weaknesses: list[str] = Field(default_factory=list)

    _clamp = field_validator(
        "overall_score", "formatting", "content", "skills", "projects", mode="before"
    )(_score)
    _lists = field_validator("strengths", "weaknesses", mode="before")(_strings)


class Recommendation(BaseModel):
    title: str = ""
    reason: str = ""
    priority: str = "Medium"
    impact: int = 0

    _impact = field_validator("impact", mode="before")(_score)
    _priority = field_validator("priority", mode="before")(_priority)


class InterviewQuestion(BaseModel):
    question: str
    category: str = "General"
    difficulty: str = "Medium"
    hint: str = ""


class PrioritySkill(BaseModel):
    skill: str
    priority: str = "Medium"
    reason: str = ""

    _priority = field_validator("priority", mode="before")(_priority)


class WeekPlan(BaseModel):
    week: str = ""
    title: str = ""
    hours: str = ""
    difficulty: str = "Medium"
    tasks: list[str] = Field(default_factory=list)

    _tasks = field_validator("tasks", mode="before")(_strings)


class MasterAnalysis(BaseModel):
    summary: str = ""
    ats: ATS = Field(default_factory=ATS)
    recommendations: list[Recommendation] = Field(default_factory=list)
    interview_questions: list[InterviewQuestion] = Field(default_factory=list)
    priority_skills: list[PrioritySkill] = Field(default_factory=list)
    weekly_plan: list[WeekPlan] = Field(default_factory=list)
    recommended_roles: list[str] = Field(default_factory=list)
    career_advice: str = ""
    next_goal: str = ""

    @field_validator("recommendations", "priority_skills", "weekly_plan", mode="before")
    @classmethod
    def _drop_bad_items(cls, value):
        return [v for v in value if isinstance(v, dict)] if isinstance(value, list) else []

    @field_validator("interview_questions", mode="before")
    @classmethod
    def _questions(cls, value):
        items = []
        for entry in value if isinstance(value, list) else []:
            if isinstance(entry, str) and entry.strip():
                items.append({"question": entry.strip()})
            elif isinstance(entry, dict) and str(entry.get("question", "")).strip():
                items.append(entry)
        return items

    @field_validator("recommended_roles", mode="before")
    @classmethod
    def _roles(cls, value):
        return _strings(value)


def parse_master_analysis(raw: Any) -> MasterAnalysis:
    """Validate AI output, falling back to an empty analysis rather than crashing."""
    try:
        return MasterAnalysis.model_validate(raw if isinstance(raw, dict) else {})
    except Exception:
        return MasterAnalysis()
