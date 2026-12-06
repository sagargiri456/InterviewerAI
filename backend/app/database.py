from sqlalchemy import create_engine
from sqlalchemy.orm import declarative_base, sessionmaker

DATABASE_URL = "sqlite:///./interviewer_ai.db"

''' Connection banane ka tarika hai SQLite database se'''
engine = create_engine(
    DATABASE_URL,
    connect_args={"check_same_thread": False}
)

''' For every request we create a new database session'''
SessionLocal = sessionmaker(
    autocommit=False,
    autoflush=False,
    bind=engine
)

Base = declarative_base()


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()