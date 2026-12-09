from __future__ import annotations

from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import Pipeline

FREE_EMAIL_DOMAINS = {"gmail.com", "yahoo.com", "outlook.com", "hotmail.com", "proton.me"}

RISK_TRAINING_DATA = [
    ("Pay registration fee ₹999 before interview guaranteed placement", 1),
    ("Deposit security fee for laptop activation urgent no interview", 1),
    ("Earn 85000 per month work from phone zero experience required", 1),
    ("Mandatory training kit purchase ₹1500 for certificate", 1),
    ("Work with our analytics team on SQL dashboards and cohort reporting", 0),
    ("Build accessible React components and write unit tests", 0),
    ("Assist faculty-led applied NLP experiments on campus datasets", 0),
    ("Reconcile merchant settlement reports and support operations", 0),
]

_RISK_CLF: Pipeline | None = None


def _get_risk_classifier() -> Pipeline:
    global _RISK_CLF
    if _RISK_CLF is None:
        texts = [t for t, _ in RISK_TRAINING_DATA]
        labels = [y for _, y in RISK_TRAINING_DATA]
        pipe = Pipeline(
            [
                ("tfidf", TfidfVectorizer(ngram_range=(1, 2))),
                ("clf", LogisticRegression(C=3.0, max_iter=300)),
            ]
        )
        pipe.fit(texts, labels)
        _RISK_CLF = pipe
    return _RISK_CLF


def evaluate_listing_risk(
    *,
    company_domain: str,
    contact_email: str,
    stipend_inr: int,
    requires_fee: bool,
    description: str,
) -> dict:
    """Detect flags needing scrutiny; never claims a listing is guaranteed safe."""
    flags: list[str] = []
    desc_lower = description.lower()

    if requires_fee or any(
        kw in desc_lower for kw in ("registration fee", "security fee", "activation fee", "kit purchase", "pay ₹")
    ):
        flags.append("Asks candidates for an upfront fee or mandatory purchase")

    domain = company_domain.strip().lower()
    if not domain:
        flags.append("Missing company website or domain information")

    email_domain = contact_email.strip().lower().split("@")[-1] if "@" in contact_email else ""
    if email_domain in FREE_EMAIL_DOMAINS:
        flags.append(f"Uses free email domain (@{email_domain}) instead of a company domain")
    elif domain and email_domain and domain not in email_domain and email_domain not in domain:
        flags.append(f"Contact email domain (@{email_domain}) does not match stated company domain ({domain})")

    if stipend_inr >= 45000 and any(kw in desc_lower for kw in ("guaranteed", "no interview", "zero experience", "work from phone")):
        flags.append("Unrealistic stipend or guaranteed-placement claim")

    # Lightweight text classifier signal
    clean_desc = description.strip()
    if clean_desc:
        clf = _get_risk_classifier()
        prob_suspicious = max(0.0, min(1.0, float(clf.predict_proba([clean_desc])[0][1])))
        if prob_suspicious >= 0.65 and not flags:
            flags.append("Listing wording matches common suspicious-offer patterns (needs manual check)")

    risk_level = "high" if len(flags) >= 2 or requires_fee else "low" if len(flags) == 1 else "none"
    return {
        "risk_level": risk_level,
        "flags": flags,
        "disclaimer": "Flags indicate items needing scrutiny. No automated check guarantees safety.",
    }
