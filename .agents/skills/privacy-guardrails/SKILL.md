---
name: privacy-guardrails
description: Enforces data-domain separation, explicit consent, foreground-only GPS wording, SMS redaction, and honest product claims across code and UI copy.
---

# Privacy & Honesty Guardrails

1. **Domain Separation:** Attendance/Location, Finance/Splits, and Career/InternHub live in separate schema tables and repository modules. Recruiter-facing views read ONLY `career_profiles` fields with `share_* = true`.
2. **Location Honesty:** Web location only works while the app is open (no background tracking). Location only prepares `suggested` entries during scheduled class windows and never claims proof of classroom presence.
3. **No Fake Integrations:** Expense inputs are strictly manual, CSV import, or pasted SMS text. Redact account numbers and account balances from SMS text before persisting; keep only parsed fields.
4. **Speech Privacy:** Mock interview screen must disclose that browser Web Speech API may use cloud speech processing and offer a typed-answer fallback.
5. **Prototype & Demo Labeling:** Seeded records carry a `"Demo data"` badge; Settings/Privacy show `"Prototype - features are proposed, not production-validated"`. InternHub shows `"Flags needing scrutiny"`, never `"verified safe"`.
