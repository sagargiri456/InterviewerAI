from datetime import datetime, timezone
from sqlalchemy import Column, Integer, Text, DateTime, ForeignKey, UniqueConstraint
from sqlalchemy.orm import relationship
from app.database import Base


class QAItem(Base):
    __tablename__ = "qa_items"

    id = Column(Integer, primary_key=True, index=True)
    session_id = Column(Integer, ForeignKey("interview_sessions.id"), nullable=False)
    question_number = Column(Integer, nullable=False)  # 1 to 5
    question_text = Column(Text, nullable=False)
    answer_text = Column(Text, nullable=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))
    answered_at = Column(DateTime, nullable=True)

    # Unique constraint on (session_id, question_number)
    __table_args__ = (
        UniqueConstraint("session_id", "question_number", name="uq_session_question"),
    )

    # Relationship
    session = relationship("InterviewSession", back_populates="qa_items")