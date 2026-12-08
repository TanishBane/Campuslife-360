from fastapi.testclient import TestClient

from app.main import app
from app.services.listing_risk import evaluate_listing_risk
from app.services.resume_ats import MAX_RESUME_UPLOAD_BYTES, score_resume_against_jd

client = TestClient(app)


def test_ats_scoring_returns_matched_and_missing_keywords() -> None:
    res = score_resume_against_jd(
        "Education: B.Sc. AI NM College. Skills: Python, SQL, Pandas. Built ML project.",
        "Looking for Data Analyst Intern with Python, SQL, Power BI, and Excel.",
    )
    assert res["overall_score"] > 0
    assert "python" in res["matched_keywords"]
    assert "power bi" in res["missing_keywords"] or "excel" in res["missing_keywords"]


def test_ats_scoring_handles_empty_and_stopword_only_inputs() -> None:
    empty_res = score_resume_against_jd("   ", "Python SQL")
    assert empty_res["overall_score"] == 0
    assert empty_res["matched_keywords"] == []

    stopword_res = score_resume_against_jd("and the for with", "is are you our")
    assert 0 <= stopword_res["overall_score"] <= 100
    assert stopword_res["relevance_score"] == 0


def test_ats_file_rejects_corrupt_pdf_and_docx() -> None:
    corrupt_pdf = client.post(
        "/ats-score-file",
        data={"job_description": "Data Analyst Intern Python SQL"},
        files={"file": ("resume.pdf", b"%PDF-1.4-corrupt-bytes", "application/pdf")},
    )
    assert corrupt_pdf.status_code == 422
    assert corrupt_pdf.json()["code"] == "HTTP_422"

    corrupt_docx = client.post(
        "/ats-score-file",
        data={"job_description": "Data Analyst Intern Python SQL"},
        files={
            "file": (
                "resume.docx",
                b"not-a-valid-zip-docx",
                "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
            )
        },
    )
    assert corrupt_docx.status_code == 422
    assert corrupt_docx.json()["code"] == "HTTP_422"


def test_ats_file_rejects_empty_unsupported_and_oversized() -> None:
    empty = client.post(
        "/ats-score-file",
        data={"job_description": "Data Analyst Intern Python SQL"},
        files={"file": ("resume.txt", b"", "text/plain")},
    )
    assert empty.status_code == 422

    unsupported = client.post(
        "/ats-score-file",
        data={"job_description": "Data Analyst Intern Python SQL"},
        files={"file": ("avatar.png", b"\x89PNG\r\n\x1a\n", "image/png")},
    )
    assert unsupported.status_code == 422

    oversized = client.post(
        "/ats-score-file",
        data={"job_description": "Data Analyst Intern Python SQL"},
        files={"file": ("huge.txt", b"a" * (MAX_RESUME_UPLOAD_BYTES + 10), "text/plain")},
    )
    assert oversized.status_code == 413


def test_ats_file_accepts_valid_txt_resume() -> None:
    res = client.post(
        "/ats-score-file",
        data={"job_description": "Looking for Python, SQL, and Pandas data intern."},
        files={
            "file": (
                "resume.txt",
                b"Education: B.Sc. AI NM College. Skills: Python, SQL, Pandas. Project: Transit ML.",
                "text/plain",
            )
        },
    )
    assert res.status_code == 200
    body = res.json()
    assert body["overall_score"] > 0
    assert "python" in body["matched_keywords"]


def test_listing_risk_flags_fee_and_free_email() -> None:
    res = evaluate_listing_risk(
        company_domain="apex-demo.com",
        contact_email="hr.apex@gmail.com",
        stipend_inr=85000,
        requires_fee=True,
        description="Pay ₹1,499 registration fee for guaranteed placement.",
    )
    assert res["risk_level"] == "high"
    assert len(res["flags"]) >= 2
    assert "No automated check guarantees safety" in res["disclaimer"]


def test_listing_risk_clean_listing_and_negative_stipend_validation() -> None:
    clean = client.post(
        "/listing-risk",
        json={
            "company_domain": "vpfintech-demo.in",
            "contact_email": "careers@vpfintech-demo.in",
            "stipend_inr": 15000,
            "requires_fee": False,
            "description": "Work with our analytics team on SQL dashboards and cohort reporting.",
        },
    )
    assert clean.status_code == 200
    assert clean.json()["risk_level"] == "none"
    assert clean.json()["flags"] == []

    bad = client.post(
        "/listing-risk",
        json={
            "company_domain": "vpfintech-demo.in",
            "contact_email": "careers@vpfintech-demo.in",
            "stipend_inr": -500,
            "requires_fee": False,
            "description": "Analytics intern",
        },
    )
    assert bad.status_code == 422
