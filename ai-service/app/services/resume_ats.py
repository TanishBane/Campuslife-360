from __future__ import annotations

import io
import re
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

COMMON_TECH_SKILLS = {
    "python", "sql", "pandas", "numpy", "scikit-learn", "fastapi", "react", "typescript",
    "javascript", "nextjs", "next.js", "tailwind", "excel", "power bi", "tableau",
    "docker", "git", "linux", "nlp", "machine learning", "statistics", "linear algebra",
    "playwright", "vitest", "postgresql", "sqlite", "figma", "rest", "api", "etl",
}


def extract_text_from_bytes(filename: str, content: bytes) -> str:
    lower = filename.lower()
    if lower.endswith(".pdf"):
        from pypdf import PdfReader

        reader = PdfReader(io.BytesIO(content))
        return "\n".join(page.extract_text() or "" for page in reader.pages).strip()
    if lower.endswith(".docx"):
        import docx

        doc = docx.Document(io.BytesIO(content))
        return "\n".join(p.text for p in doc.paragraphs).strip()
    return content.decode("utf-8", errors="ignore").strip()


def _extract_keywords(text: str) -> set[str]:
    lower = text.lower()
    found = {kw for kw in COMMON_TECH_SKILLS if kw in lower}
    tokens = set(re.findall(r"\b[a-z][a-z0-9+#.-]{2,}\b", lower))
    stopwords = {
        "and", "the", "for", "with", "that", "this", "from", "have", "will", "your",
        "are", "you", "our", "work", "team", "role", "intern", "internship", "using",
        "build", "data", "skills", "experience", "required", "preferred", "strong",
    }
    meaningful = {t for t in tokens if t not in stopwords and len(t) >= 4}
    return found | meaningful


def score_resume_against_jd(resume_text: str, job_description: str) -> dict:
    clean_resume = resume_text.strip()
    clean_jd = job_description.strip()
    if not clean_resume or not clean_jd:
        return {
            "overall_score": 0,
            "keywords_score": 0,
            "structure_score": 0,
            "relevance_score": 0,
            "matched_keywords": [],
            "missing_keywords": [],
        }

    jd_keywords = _extract_keywords(clean_jd)
    resume_lower = clean_resume.lower()

    matched = sorted([kw for kw in jd_keywords if kw in resume_lower])
    missing = sorted([kw for kw in jd_keywords if kw not in resume_lower])

    # Prioritize known technical skills first in display
    matched_sorted = sorted(matched, key=lambda k: (k not in COMMON_TECH_SKILLS, k))[:15]
    missing_sorted = sorted(missing, key=lambda k: (k not in COMMON_TECH_SKILLS, k))[:12]

    keywords_score = int(round((len(matched) / max(1, len(jd_keywords))) * 100))

    # Structure score based on presence of key resume sections & bullet points
    sections = ["education", "skill", "project", "experience", "intern", "summary"]
    section_hits = sum(1 for s in sections if s in resume_lower)
    word_count = len(clean_resume.split())
    length_pts = 30 if 120 <= word_count <= 900 else 15
    structure_score = min(100, section_hits * 15 + length_pts)

    # TF-IDF cosine similarity for relevance
    vectorizer = TfidfVectorizer(stop_words="english", ngram_range=(1, 2))
    matrix = vectorizer.fit_transform([clean_resume, clean_jd])
    sim = float(cosine_similarity(matrix[0:1], matrix[1:2])[0][0])
    relevance_score = min(100, int(round(sim * 180)))

    overall_score = int(round(0.45 * keywords_score + 0.30 * relevance_score + 0.25 * structure_score))
    overall_score = max(5, min(98, overall_score))

    return {
        "overall_score": overall_score,
        "keywords_score": min(100, keywords_score),
        "structure_score": structure_score,
        "relevance_score": relevance_score,
        "matched_keywords": matched_sorted,
        "missing_keywords": missing_sorted,
    }
