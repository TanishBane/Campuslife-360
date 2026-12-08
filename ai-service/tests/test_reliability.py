from fastapi.testclient import TestClient

from app import main
from app.main import app

client = TestClient(app, raise_server_exceptions=False)


def test_ready_endpoint_warm_up_succeeds() -> None:
    response = client.get("/ready")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "ready"
    assert data["service"] == "campuslife360-ai-service"


def test_request_id_is_propagated() -> None:
    response = client.get("/health", headers={"x-request-id": "test-request-123"})
    assert response.status_code == 200
    assert response.headers["x-request-id"] == "test-request-123"
    assert "x-response-time-ms" in response.headers


def test_oversized_resume_upload_is_rejected(monkeypatch) -> None:
    monkeypatch.setattr(main, "MAX_UPLOAD_BYTES", 32)
    response = client.post(
        "/ats-score-file",
        data={"job_description": "python data internship"},
        files={"file": ("resume.txt", b"x" * 64, "text/plain")},
    )
    assert response.status_code == 413
    body = response.json()
    assert body["code"] == "request_error"
    assert body["request_id"] != "-"


def test_corrupt_pdf_returns_actionable_422() -> None:
    response = client.post(
        "/ats-score-file",
        data={"job_description": "python data internship"},
        files={"file": ("resume.pdf", b"%PDF-not-really-a-pdf", "application/pdf")},
    )
    assert response.status_code == 422
    body = response.json()
    assert "Could not read" in body["error"]
    assert body["request_id"] != "-"
