from __future__ import annotations

from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import Pipeline

MERCHANT_RULES: dict[str, str] = {
    "canteen": "canteen",
    "anand stall": "canteen",
    "vada pav": "canteen",
    "mess": "canteen",
    "tiffin": "canteen",
    "best bus": "commute",
    "metro": "commute",
    "rickshaw": "commute",
    "uber": "commute",
    "ola": "commute",
    "railway": "commute",
    "cafe": "cafe",
    "coffee": "cafe",
    "starbucks": "cafe",
    "third wave": "cafe",
    "chai": "cafe",
    "spotify": "subscriptions",
    "netflix": "subscriptions",
    "youtube": "subscriptions",
    "icloud": "subscriptions",
    "xerox": "stationery",
    "printout": "stationery",
    "notebook": "stationery",
    "book": "stationery",
    "fest": "fest",
    "pass": "fest",
    "hackathon": "fest",
}

TRAINING_SAMPLES = [
    ("dosa idli thali campus lunch", "canteen"),
    ("sandwich samosa snack counter", "canteen"),
    ("auto fare local train ticket", "commute"),
    ("bus pass metro card recharge", "commute"),
    ("cold brew latte espresso bakery", "cafe"),
    ("boba tea croissant hangout", "cafe"),
    ("monthly prime music cloud storage", "subscriptions"),
    ("gym ott streaming renewal", "subscriptions"),
    ("pen paper binding spiral lab manual", "stationery"),
    ("photocopy notes assignment print", "stationery"),
    ("college fest dj night registration", "fest"),
    ("cultural event stall ticket", "fest"),
    ("pharmacy medical haircut miscellaneous", "other"),
]

_MODEL: Pipeline | None = None


def _get_model() -> Pipeline:
    global _MODEL
    if _MODEL is None:
        texts = [t for t, _ in TRAINING_SAMPLES]
        labels = [lbl for _, lbl in TRAINING_SAMPLES]
        pipe = Pipeline(
            [
                ("tfidf", TfidfVectorizer(ngram_range=(1, 2))),
                ("clf", LogisticRegression(C=5.0, max_iter=300)),
            ]
        )
        pipe.fit(texts, labels)
        _MODEL = pipe
    return _MODEL


def warm_up() -> None:
    """Train the lazy classifier now so readiness reflects real serving capability."""
    _get_model()


def classify_expense(merchant: str, note: str = "") -> tuple[str, str, float]:
    """Classify an expense using deterministic merchant rules first, then lightweight TF-IDF NLP."""
    combined = f"{merchant} {note}".lower().strip()
    for keyword, category in MERCHANT_RULES.items():
        if keyword in combined:
            return category, "merchant_rule", 0.98

    model = _get_model()
    proba = model.predict_proba([combined])[0]
    classes = model.classes_
    best_idx = int(proba.argmax())
    confidence = float(proba[best_idx])
    category = str(classes[best_idx]) if confidence >= 0.18 else "other"
    return category, "nlp_fallback", round(confidence, 2)
