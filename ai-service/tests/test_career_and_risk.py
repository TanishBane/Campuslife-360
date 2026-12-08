from app.services.listing_risk import evaluate_listing_risk
from app.services.resume_ats import score_resume_against_jd


def test_ats_scoring_returns_matched_and_missing_keywords() -> None:
    res = score_resume_against_jd(
        "Education: B.Sc. AI NM College. Skills: Python, SQL, Pandas. Built ML project.",
        "Looking for Data Analyst Intern with Python, SQL, Power BI, and Excel.",
    )
    assert res["overall_score"] > 0
    assert "python" in res["matched_keywords"]
    assert "power bi" in res["missing_keywords"] or "excel" in res["missing_keywords"]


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
