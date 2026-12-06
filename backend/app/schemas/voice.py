from pydantic import BaseModel, Field


class TranscribeResponse(BaseModel):
    transcript: str


class SpeakRequest(BaseModel):
    text: str = Field(..., min_length=1, max_length=2000, description="Question text to speak")