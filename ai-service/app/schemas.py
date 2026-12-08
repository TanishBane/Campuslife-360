from pydantic import BaseModel


class HealthResponse(BaseModel):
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
