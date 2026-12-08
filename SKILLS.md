# CampusLife 360 — Project Skills Registry

This repository uses project-scoped Antigravity skills under `.agents/skills/` alongside built-in/global Antigravity skills.

| Skill | Location | Purpose | Source |
| :--- | :--- | :--- | :--- |
| `attendance-math` | `.agents/skills/attendance-math/SKILL.md` | Deterministic attendance, projection, can-miss, and recovery formulas + required Vitest edge-case assertions. | Project-authored |
| `design-system` | `.agents/skills/design-system/SKILL.md` | Deep ink-navy / electric lime / coral / mint tokens, Space Grotesk + Inter, WCAG AA contrast, reduced-motion, non-color-only status. | Project-authored |
| `llm-structured-output` | `.agents/skills/llm-structured-output/SKILL.md` | `LLMProvider` abstraction, Zod/Pydantic structured outputs, retries, offline demo fallback, and anti-fabrication rules. | Project-authored |
| `privacy-guardrails` | `.agents/skills/privacy-guardrails/SKILL.md` | Domain separation, explicit opt-in consent, foreground-only GPS wording, SMS redaction, and honest UI claims. | Project-authored |
| `demo-seed-data` | `.agents/skills/demo-seed-data/SKILL.md` | Idempotent NM College Mumbai demo seed dataset with clear "Demo data" labels and 25–30 InternHub listings. | Project-authored |
| `qa-browser-verification` | `.agents/skills/qa-browser-verification/SKILL.md` | Phase-end real-browser verification checklist at 360px mobile and 1440px desktop, console/network audit, screenshots. | Project-authored |
| `tailwind-design-system` | `.agents/skills/tailwind-design-system/SKILL.md` | Tailwind CSS v4 `@theme` design tokens, semantic surfaces, component variants, and responsive patterns. | GitHub (`wshobson/agents@tailwind-design-system` via `npx skills`) |
| `interaction-design` | `.agents/skills/interaction-design/SKILL.md` | Microinteractions, motion timing/easing guidelines, loading skeletons, gesture/toast feedback, and reduced-motion polish. | GitHub (`wshobson/agents@interaction-design` via `npx skills`) |
