from pydantic_settings import BaseSettings, SettingsConfigDict
from pathlib import Path

class Settings(BaseSettings):
    PROJECT_NAME: str
    DATABASE_URL: str  
    OPENAI_API_KEY: str
    DEBUG: bool = False
    DEFAULT_MODEL: str
    CHROMA_PATH: str = str(Path(__file__).resolve().parent.parent / "chroma_db")
    COLLECTION_NAME: str = "role_knowledge" 
    EMBEDDING_MODEL: str = "text-embedding-3-small"
    ENVIRONMENT: str = "development"
    JWT_SECRET_KEY: str = ""
    ALLOWED_ORIGINS: str = "http://localhost:3000,http://127.0.0.1:3000"
    model_config = SettingsConfigDict(
        env_file=Path(__file__).with_name(".env"),
        extra="ignore",
    )

settings = Settings()


'''
    Interview Question Alert 🚨

    Agar interviewer pooche:

    Why use BaseSettings instead of environment variables directly?

    Answer:

    Centralized configuration
    Type validation (bool, int, str)
    Secrets codebase se bahar rehte hain
    Different environments (dev/staging/prod) handle karna easy hota hai

'''