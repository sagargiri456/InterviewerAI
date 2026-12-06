from enum import Enum
from typing import Literal, Optional, List
from pydantic import BaseModel, Field
from datetime import datetime

class AllowedRole(str, Enum):
    python_developer = "python_developer"
    react_developer = "react_developer"
    fullstack_developer = "fullstack_developer"


class StartInterviewResponse(BaseModel):
    session_id: int
    question_number: int
    total_questions: int = 5
    question: str


class SubmitAnswerRequest(BaseModel):
    answer_text: str = Field(..., min_length=1, description="Candidate's answer text")


class SubmitAnswerResponse(BaseModel):
    status: Literal["in_progress", "completed"]
    question_number: Optional[int] = None
    total_questions: int = 5
    question: Optional[str] = None


class QAItemOut(BaseModel):
    question_number: int
    question_text: str
    answer_text: Optional[str] = None


class InterviewDetailResponse(BaseModel):
    id: int
    role: str
    status: str
    current_question_number: int
    qa_items: List[QAItemOut]


class InterviewHistoryItem(BaseModel):
    id: int
    role: str
    status: str
    created_at: datetime
    overall_score: Optional[int] = None