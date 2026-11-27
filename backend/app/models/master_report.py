from typing import Any, Dict, List

from pydantic import BaseModel, Field


class MasterReport(BaseModel):
    """Everything the frontend needs, produced by one /api/analyze call."""

    candidate: Dict[str, Any] = Field(default_factory=dict)
    target: Dict[str, Any] = Field(default_factory=dict)
    validation: Dict[str, Any] = Field(default_factory=dict)
    scores: Dict[str, Any] = Field(default_factory=dict)
    ats: Dict[str, Any] = Field(default_factory=dict)
    job_match: Dict[str, Any] = Field(default_factory=dict)
    skill_verification: Dict[str, Any] = Field(default_factory=dict)
    evidence: Dict[str, Any] = Field(default_factory=dict)
    link_analysis: List[Dict[str, Any]] = Field(default_factory=list)
    summary: str = ""
    suggestions: List[str] = Field(default_factory=list)
    recommendations: List[Dict[str, Any]] = Field(default_factory=list)
    roadmap: Dict[str, Any] = Field(default_factory=dict)
    interview_questions: List[Dict[str, Any]] = Field(default_factory=list)
    career_advice: Dict[str, Any] = Field(default_factory=dict)
