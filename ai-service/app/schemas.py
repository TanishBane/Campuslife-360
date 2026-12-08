from pydantic import BaseModel


class HealthResponse(BaseModel):
    status: str
    service: str
    version: str
    cpu_only: bool


class ReadyResponse(BaseModel):
    status: str
    service: str
    version: str
    cpu_only: bool


class ExpenseClassifyRequest(BaseModel):
    merchant: str
    note: str = ""


class ExpenseClassifyResponse(BaseModel):
    category: str
    method: str
    confidence: float


class AtsScoreRequest(BaseModel):
    resume_text: str
    job_description: str


class AtsScoreResponse(BaseModel):
    overall_score: int
    keywords_score: int
    structure_score: int
    relevance_score: int
    matched_keywords: list[str]
    missing_keywords: list[str]
    extracted_text: str = ""


class ListingRiskRequest(BaseModel):
    company_domain: str = ""
    contact_email: str = ""
    stipend_inr: int = 0
    requires_fee: bool = False
    description: str


class ListingRiskResponse(BaseModel):
    risk_level: str
    flags: list[str]
    disclaimer: str
