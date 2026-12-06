import logging
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from slowapi import _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded

from app.config import settings
from app.database import engine, Base
import app.models  # Models register karne ke liye
from app.routers import interview, auth, voice
from app.core.limiter import limiter

logger = logging.getLogger(__name__)

# Production security check: default JWT secret key block karein
ENVIRONMENT = settings.ENVIRONMENT
JWT_SECRET = settings.JWT_SECRET_KEY
if ENVIRONMENT == "production" and (
    not JWT_SECRET or "change-this" in JWT_SECRET or "dev-secret" in JWT_SECRET
):
    raise RuntimeError("Unsafe JWT_SECRET_KEY detected in production environment!")

Base.metadata.create_all(bind=engine)

app = FastAPI(
    title=settings.PROJECT_NAME or "InterviewerAI API",
    docs_url="/docs" if ENVIRONMENT != "production" else None,  # Production mein Swagger hide karein
    redoc_url=None,
)

# Rate Limiter attach karein
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

# Dynamic CORS Origins (.env se comma-separated list read karein)
allowed_origins = [
    origin.strip() for origin in settings.ALLOWED_ORIGINS.split(",") if origin.strip()
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type"],
)


# Basic Security Headers Middleware
@app.middleware("http")
async def add_security_headers(request: Request, call_next):
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    return response


app.include_router(auth.router, prefix="/api")
app.include_router(interview.router, prefix="/api")
app.include_router(voice.router, prefix="/api")


@app.get("/api/health")
def health_check():
    return {"status": "ok", "environment": ENVIRONMENT}
