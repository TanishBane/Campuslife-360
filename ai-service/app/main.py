import os
from typing import Annotated

from fastapi import FastAPI, File, Form, HTTPException, Request, UploadFile
from fastapi.encoders import jsonable_encoder
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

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
from app.services.resume_ats import (
    MAX_RESUME_UPLOAD_BYTES,
    FileExtractionError,
    extract_text_from_bytes,
    score_resume_against_jd,
)

app = FastAPI(
    title="CampusLife 360 AI Service",
    version="0.1.0",
    description="CPU-only FastAPI service for ATS scoring, expense classification, and listing risk checks.",
)

raw_origins = os.getenv("CORS_ORIGINS", "http://localhost:3000,http://127.0.0.1:3000")
allowed_origins = [origin.strip() for origin in raw_origins.split(",") if origin.strip()]

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["Content-Type", "Authorization"],
)


@app.exception_handler(HTTPException)
async def http_exception_handler(_request: Request, exc: HTTPException) -> JSONResponse:
    return JSONResponse(
        status_code=exc.status_code,
        content={
            "detail": exc.detail,
            "error": str(exc.detail),
            "code": f"HTTP_{exc.status_code}",
        },
    )


@app.exception_handler(RequestValidationError)
async def validation_exception_handler(_request: Request, exc: RequestValidationError) -> JSONResponse:
    return JSONResponse(
        status_code=422,
        content={
            "detail": jsonable_encoder(exc.errors()),
            "error": "Request validation failed",
            "code": "VALIDATION_ERROR",
        },
    )


@app.exception_handler(Exception)
async def unhandled_exception_handler(_request: Request, _exc: Exception) -> JSONResponse:
    return JSONResponse(
        status_code=500,
        content={
            "detail": "Internal AI service error",
            "error": "Internal AI service error",
            "code": "INTERNAL_ERROR",
        },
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
    return AtsScoreResponse(**res, extracted_text=payload.resume_text.strip())


@app.post("/ats-score-file", response_model=AtsScoreResponse)
async def ats_score_file(
    job_description: Annotated[str, Form(max_length=50_000)],
    file: Annotated[UploadFile, File()],
) -> AtsScoreResponse:
    clean_jd = job_description.strip()
    if len(clean_jd) < 10:
        raise HTTPException(
            status_code=422,
            detail="Job description must be at least 10 characters.",
        )

    raw = await file.read(MAX_RESUME_UPLOAD_BYTES + 1)
    if len(raw) > MAX_RESUME_UPLOAD_BYTES:
        raise HTTPException(
            status_code=413,
            detail="Resume file exceeds the 5 MB upload limit.",
        )

    try:
        text = extract_text_from_bytes(file.filename or "resume.txt", raw)
    except FileExtractionError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc

    res = score_resume_against_jd(text, clean_jd)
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
