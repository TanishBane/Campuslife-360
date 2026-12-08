from fastapi.testclient import TestClient

from app.main import app
from app.services.expense_classifier import classify_expense

client = TestClient(app)


def test_merchant_rule_priority() -> None:
    cat, method, conf = classify_expense("NM Canteen", "Vada pav")
    assert cat == "canteen"
    assert method == "merchant_rule"
    assert 0.9 <= conf <= 1.0


def test_nlp_fallback_classifies_unseen_text() -> None:
    cat, method, conf = classify_expense("Campus Bindery", "spiral binding assignment print")
    assert cat == "stationery"
    assert method == "nlp_fallback"
    assert 0.0 <= conf <= 1.0


def test_empty_input_falls_back_safely() -> None:
    cat, method, conf = classify_expense("   ", "")
    assert cat == "other"
    assert method == "empty_fallback"
    assert conf == 0.0


def test_classify_expense_endpoint_rejects_blank_merchant() -> None:
    res = client.post("/classify-expense", json={"merchant": "", "note": "tea"})
    assert res.status_code == 422
    assert res.json()["code"] == "VALIDATION_ERROR"


def test_classify_expense_endpoint_clamps_confidence() -> None:
    res = client.post(
        "/classify-expense",
        json={"merchant": "Third Wave Coffee", "note": "iced latte"},
    )
    assert res.status_code == 200
    data = res.json()
    assert data["category"] == "cafe"
    assert 0.0 <= data["confidence"] <= 1.0
