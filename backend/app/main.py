from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config.settings import settings
from app.routers import analyze, auth, interview, report, support

app = FastAPI(
    title="WayHire API",
    description="AI Recruitment Platform Backend",
    version="1.1.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(analyze.router)
app.include_router(interview.router)
app.include_router(report.router)
app.include_router(auth.router)
app.include_router(support.router)


@app.get("/")
def root():
    return {"message": "Welcome to WayHire Backend 🚀"}


@app.get("/health")
def health():
    return {
        "status": "healthy",
        "backend": "running",
        "ai_configured": bool(settings.GEMINI_API_KEY),
    }
