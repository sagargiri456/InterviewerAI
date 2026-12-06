from fastapi import FastAPI
from app.config import settings
from fastapi.middleware.cors import CORSMiddleware
from app.database import engine, Base
from app.models import *  # Models ko register karne ke liye import zaroori hai
from app.routers import interview, auth, voice


# Startup par saari tables create karein
Base.metadata.create_all(bind=engine)
app = FastAPI(
    title = settings.PROJECT_NAME
)

origins = [
    "http://192.168.29.172:3000",
    "http://localhost:3000"
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router, prefix="/api")
app.include_router(interview.router, prefix="/api")
app.include_router(voice.router, prefix="/api")

@app.get("/")
async def root():
    return {
        "message": "Success!"
    }

@app.get("/api/health")
async def health_check():
    return {
        "status": "ok"
    }