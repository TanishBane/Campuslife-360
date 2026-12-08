from __future__ import annotations

import logging
import os
import time
import uuid
from contextvars import ContextVar
from typing import Annotated

from fastapi import FastAPI, File, Form, HTTPException, Request, UploadFile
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
    ReadyResponse,
)
from app.services.expense_classifier import classify_expense
from app.services.expense_classifier import warm_up as warm_up_expense_classifier
from app.services.listing_risk import evaluate_listing_risk
from app.services.resume_ats import extract_text_from_bytes, score_resume_against_jd

logger = logging.getLogger("campuslife360.ai_service")
if not logger.handlers:
    logging.basicConfig(level=os.getenv("LOG_LEVEL", "INFO").upper())

SERVICE_NAME = "campuslife360-ai-service"
SERVICE_VERSION = "0.1.0"
MAX_UPLOAD_BYTES = int(os.getenv("MAX_UPLOAD_BYTES", str(10 * 1024 * 1024)))
request_id_ctx: ContextVar[str] = ContextVar("request_id", default="-")


def _cors_origins() -> list[str]:
    raw = os.getenv("CORS_ORIGINS", "http://localhost:3000,http://127.0.0.1:3000")
    return [origin.strip() for origin in raw.split(",") if origin.strip()]


def _request_id(request: Request) -> str:
    return getattr(request.state, "request_id", request_id_ctx.get())


app = FastAPI(
    title="CampusLife 360 AI Service",
    version=SERVICE_VERSION,
    description="CPU-only FastAPI service for ATS scoring, expense classification, and listing risk checks.",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=_cors_origins(),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.middleware("http")
async def request_context_middleware(request: Request, call_next):
    request_id = (request.headers.get("x-request-id") or "").strip()[:64] or uuid.uuid4().hex
    request.state.request_id = request_id
    token = request_id_ctx.set(request_id)
    started = time.perf_counter()
    try:
        response = await call_next(request)
    finally:
        request_id_ctx.reset(token)

    duration_ms = (time.perf_counter() - started) * 1000
    response.headers["x-request-id"] = request_id
    response.headers["x-response-time-ms"] = f"{duration_ms:.1f}"
    logger.info(
        "request_completed method=%s path=%s status=%s duration_ms=%.1f request_id=%s",
        request.method,
        request.url.path,
        response.status_code,
        duration_ms,
        request_id,
    )
    return response


@app.exception_handler(HTTPException)
async def http_exception_handler(request: Request, exc: HTTPException) -> JSONResponse:
    return JSONResponse(
        status_code=exc.status_code,
        content={
            "error": exc.detail,
            "code": "request_error",
            "request_id": _request_id(request),
        },
        headers=exc.headers,
    )


@app.exception_handler(Exception)
async def unhandled_exception_handler(request: Request, exc: Exception) -> JSONResponse:
    logger.error(
        "unhandled_error path=%s request_id=%s",
        request.url.path,
        _request_id(request),
        exc_info=(type(exc), exc, exc.__traceback__),
    )
    return JSONResponse(
        status_code=500,
        content={
            "error": "AI service failed to process the request.",
            "code": "internal_error",
            "request_id": _request_id(request),
        },
    )


@app.get("/health", response_model=HealthResponse)
def health() -> HealthResponse:
    """Liveness probe: cheap check that the process is serving requests."""
    return HealthResponse(
        status="ok",
        service=SERVICE_NAME,
        version=SERVICE_VERSION,
        cpu_only=True,
    )


@app.get("/ready", response_model=ReadyResponse)
def ready() -> ReadyResponse:
    """Readiness probe: verifies model dependencies can actually serve traffic."""
    try:
        warm_up_expense_classifier()
        score_resume_against_jd("python sql project", "python sql internship")
    except Exception as exc:  # pragma: no cover - defensive path
        logger.error(
            "readiness_check_failed",
            exc_info=(type(exc), exc, exc.__traceback__),
        )
        raise HTTPException(
            status_code=503, detail="AI service dependencies are not ready."
        ) from exc
    return ReadyResponse(
        status="ready",
        service=SERVICE_NAME,
        version=SERVICE_VERSION,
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
    job_description: Annotated[str, Form(...)],
    file: Annotated[UploadFile, File(...)],
) -> AtsScoreResponse:
    max_mb = MAX_UPLOAD_BYTES // (1024 * 1024)
    if file.size is not None and file.size > MAX_UPLOAD_BYTES:
        raise HTTPException(
            status_code=413,
            detail=f"Resume file is too large (max {max_mb} MB).",
        )

    raw = await file.read()
    if len(raw) > MAX_UPLOAD_BYTES:
        raise HTTPException(
            status_code=413,
            detail=f"Resume file is too large (max {max_mb} MB).",
        )

    try:
        text = extract_text_from_bytes(file.filename or "resume.txt", raw)
    except Exception as exc:
        logger.warning(
            "resume_extract_failed filename=%s request_id=%s",
            file.filename,
            request_id_ctx.get(),
            exc_info=(type(exc), exc, exc.__traceback__),
        )
        raise HTTPException(
            status_code=422,
            detail="Could not read this PDF/DOCX. Upload a valid text-based document.",
        ) from exc

    if not text.strip():
        raise HTTPException(
            status_code=422,
            detail="No extractable text found in this file. Try a different PDF/DOCX.",
        )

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
