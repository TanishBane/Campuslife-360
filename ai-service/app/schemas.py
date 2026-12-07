from pydantic import BaseModel


class HealthResponse(BaseModel):
    status: str
    service: str
    version: str
    cpu_only: bool
