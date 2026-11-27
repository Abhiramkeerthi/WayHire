from typing import Dict, List

from pydantic import BaseModel, Field


class CandidateProfile(BaseModel):
    identity: Dict = Field(default_factory=dict)
    online_presence: Dict = Field(default_factory=dict)
    resume: Dict = Field(default_factory=dict)
    links: List[str] = Field(default_factory=list)
