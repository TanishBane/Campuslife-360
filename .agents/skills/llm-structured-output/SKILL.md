---
name: llm-structured-output
description: Provider-abstraction pattern for Gemini API structured JSON outputs, Zod/Pydantic validation, retries, and offline demo fallbacks. Use for timetable vision OCR, resume bullet rewriting, and mock interview evaluation.
---

# LLM Structured Output Rules

## Strict Scope
LLMs are ONLY used for:
1. Timetable image extraction (Vision primary; Tesseract.js fallback) -> always routed to editable confirmation UI.
2. Resume bullet rewriting -> **must never fabricate metrics**; measurable impact is added ONLY when supported by the source resume text.
3. Mock-interview rubric evaluation (clarity, STAR structure, role relevance).

## Implementation Pattern
- All calls go through `LLMProvider` (`web/src/lib/llm/provider.ts`).
- Enforce `responseMimeType: "application/json"` + `responseJsonSchema`, then validate with Zod before returning.
- If `GEMINI_API_KEY` is missing, rate-limited, or throws, automatically fall back to `DemoFallbackLLMProvider` with `sourceMode: "demo_fallback"`.
- Every AI-generated UI surface must display an `"AI feedback may be imperfect"` disclosure.
