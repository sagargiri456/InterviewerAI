from typing import List
from pydantic import BaseModel, Field


class ReportResponse(BaseModel):
    overall_score: int = Field(..., ge=1, le=10)
    summary: str = Field(..., min_length=1)
    strengths: List[str] = Field(default_factory=list)
    improvements: List[str] = Field(..., min_length=1)