from sqlalchemy import create_engine
from sqlalchemy.orm import declarative_base, sessionmaker
from app.config import settings

DATABASE_URL = settings.DATABASE_URL

''' Connection banane ka tarika hai SQLite database se'''
engine = create_engine(
    DATABASE_URL,
    # connect_args={"check_same_thread": False}
    '''
    in production I have used neondb postgresql so I have
    commented the above connect_args.
    '''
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