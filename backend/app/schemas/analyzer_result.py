from typing import Any

from pydantic import BaseModel, Field


class AnalyzerResult(BaseModel):
    platform: str
    accessible: bool
    score: int = 0
    confidence: int = 0
    facts: dict[str, Any] = Field(default_factory=dict)
    warnings: list[str] = Field(default_factory=list)
    evidence: list[str] = Field(default_factory=list)
