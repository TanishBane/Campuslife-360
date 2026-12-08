from fastapi import FastAPI, File, Form, UploadFile
from fastapi.middleware.cors import CORSMiddleware

from app.schemas import (
    AtsScoreRequest,
    AtsScoreResponse,
    ExpenseClassifyRequest,
    ExpenseClassifyResponse,
    HealthResponse,
    ListingRiskRequest,
    ListingRiskResponse,
)
from app.services.expense_classifier import classify_expense
from app.services.listing_risk import evaluate_listing_risk
from app.services.resume_ats import extract_text_from_bytes, score_resume_against_jd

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


@app.post("/ats-score", response_model=AtsScoreResponse)
def ats_score_json(payload: AtsScoreRequest) -> AtsScoreResponse:
    res = score_resume_against_jd(payload.resume_text, payload.job_description)
    return AtsScoreResponse(**res, extracted_text=payload.resume_text)


@app.post("/ats-score-file", response_model=AtsScoreResponse)
async def ats_score_file(
    job_description: str = Form(...),
    file: UploadFile = File(...),
) -> AtsScoreResponse:
    raw = await file.read()
    text = extract_text_from_bytes(file.filename or "resume.txt", raw)
    res = score_resume_against_jd(text, job_description)
    return AtsScoreResponse(**res, extracted_text=text)


@app.post("/listing-risk", response_model=ListingRiskResponse)
def listing_risk_route(payload: ListingRiskRequest) -> ListingRiskResponse:
    res = evaluate_listing_risk(
        company_domain=payload.company_domain,
        contact_email=payload.contact_email,
        stipend_inr=payload.stipend_inr,
        requires_fee=payload.requires_fee,
        description=payload.description,
    )
    return ListingRiskResponse(**res)
