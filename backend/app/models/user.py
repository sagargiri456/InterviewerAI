from app.database import Base
from sqlalchemy import Column, Integer, String, DateTime
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship



class User(Base):
    __tablename__ = "users"

    id = Column(
        Integer,
        primary_key = True,
        index = True
    )

    email = Column(
        String,
        unique=True,
        nullable=False,
        index=True
    )

    hashed_password = Column(
        String,
        nullable=False,
    )

    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now()
    )
    ''' 
    timezone=True ye batata hai ki yahan
    timezone v dalna chahiye timestamp dete baqt bina timezone ke 
    timestamp accept nhi hoga. 
    '''
    # One-to-many relationship with interview_sessions
    sessions = relationship("InterviewSession", back_populates="user")



''' 
    hamne id and email dono ko index kar diya hai fast search ke liye
    to dono me se koi v use karke ham fast search perform kar sakte hain.
'''