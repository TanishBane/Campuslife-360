from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.schemas import HealthResponse

app = FastAPI(
    title="CampusLife 360 AI Service",
    version="0.1.0",
    description="CPU-only FastAPI service for ATS scoring, expense classification, and listing risk checks.",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health", response_model=HealthResponse)
def health() -> HealthResponse:
    """Return service liveness and mode metadata."""
    return HealthResponse(
        status="ok",
        service="campuslife360-ai-service",
        version="0.1.0",
        cpu_only=True,
    )
