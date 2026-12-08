from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.schemas import ExpenseClassifyRequest, ExpenseClassifyResponse, HealthResponse
from app.services.expense_classifier import classify_expense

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


@app.post("/classify-expense", response_model=ExpenseClassifyResponse)
def classify_expense_route(payload: ExpenseClassifyRequest) -> ExpenseClassifyResponse:
    category, method, confidence = classify_expense(payload.merchant, payload.note)
    return ExpenseClassifyResponse(category=category, method=method, confidence=confidence)
