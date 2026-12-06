from datetime import datetime, timezone
from sqlalchemy import Column, Integer, Text, DateTime, ForeignKey
from sqlalchemy.orm import relationship
from app.database import Base


class Report(Base):
    __tablename__ = "reports"

    id = Column(Integer, primary_key=True, index=True)
    session_id = Column(
        Integer, ForeignKey("interview_sessions.id"), unique=True, nullable=False
    )
    overall_score = Column(Integer, nullable=False)  # 1 to 10
    summary = Column(Text, nullable=False)
    strengths = Column(Text, nullable=False)     # Stored as JSON string
    improvements = Column(Text, nullable=False)  # Stored as JSON string
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))

    # Relationship
    session = relationship("InterviewSession", back_populates="report")