from __future__ import annotations

from typing import List, Literal, Optional
from pydantic import BaseModel, Field


class ReportContext(BaseModel):
    title: str = "Chest X-Ray Report"
    findings: str = ""
    impression: str = ""
    limitations: str = (
        "AI-assisted decision-support report. Final diagnostic authority rests with a qualified radiologist."
    )


class ChatRequest(BaseModel):
    message: str = Field(min_length=1, max_length=1000)
    report_id: Optional[str] = None
    mode: Literal["help_desk", "report"] = "help_desk"
    report: Optional[ReportContext] = None
    history: List[dict] = Field(default_factory=list)


class ChatAnswer(BaseModel):
    supported: bool
    answer: str
    evidence: List[str] = Field(default_factory=list)
