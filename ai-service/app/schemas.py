from pydantic import BaseModel, Field, field_validator


class HealthResponse(BaseModel):
    status: str
    service: str
    version: str
    cpu_only: bool


class ExpenseClassifyRequest(BaseModel):
    merchant: str = Field(..., min_length=1, max_length=200)
    note: str = Field(default="", max_length=1000)

    @field_validator("merchant")
    @classmethod
    def merchant_must_not_be_blank(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("merchant must not be blank")
        return cleaned


class ExpenseClassifyResponse(BaseModel):
    category: str
    method: str
    confidence: float = Field(..., ge=0.0, le=1.0)


class AtsScoreRequest(BaseModel):
    resume_text: str = Field(..., max_length=100_000)
    job_description: str = Field(..., max_length=50_000)


class AtsScoreResponse(BaseModel):
    overall_score: int = Field(..., ge=0, le=100)
    keywords_score: int = Field(..., ge=0, le=100)
    structure_score: int = Field(..., ge=0, le=100)
    relevance_score: int = Field(..., ge=0, le=100)
    matched_keywords: list[str]
    missing_keywords: list[str]
    extracted_text: str = ""


class ListingRiskRequest(BaseModel):
    company_domain: str = Field(default="", max_length=255)
    contact_email: str = Field(default="", max_length=255)
    stipend_inr: int = Field(default=0, ge=0, le=10_000_000)
    requires_fee: bool = False
    description: str = Field(..., max_length=20_000)


class ListingRiskResponse(BaseModel):
    risk_level: str
    flags: list[str]
    disclaimer: str
