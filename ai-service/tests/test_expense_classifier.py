from app.services.expense_classifier import classify_expense


def test_merchant_rule_priority() -> None:
    cat, method, conf = classify_expense("NM Canteen", "Vada pav")
    assert cat == "canteen"
    assert method == "merchant_rule"
    assert conf >= 0.9


def test_nlp_fallback_classifies_unseen_text() -> None:
    cat, method, _ = classify_expense("Campus Bindery", "spiral binding assignment print")
    assert cat == "stationery"
    assert method == "nlp_fallback"
