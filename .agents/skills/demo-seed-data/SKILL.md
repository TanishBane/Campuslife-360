---
name: demo-seed-data
description: Generates idempotent, clearly labeled NM College Mumbai demo seed data for all 5 pillars, including 25-30 InternHub listings with deliberate risk flags.
---

# Demo Seed Data Rules

- Target context: **NM College & SVKM Campuses, Vile Parle, Mumbai** (e.g., B.Sc. AI & Data Analytics subjects).
- Every seeded dataset must be idempotent (`seedDemoData()` can be re-run safely from Demo Mode).
- All seeded items must carry `isDemo: true` (or source `"demo"`) and render a subtle `"Demo data"` pill in the UI.
- InternHub seed must contain **25–30** realistic but clearly fake listings, including at least 5–6 deliberately suspicious ones (asks for registration fee, `@gmail.com` contact, domain mismatch, unrealistic stipend, missing company info) to demonstrate the risk flag detector.
- Never include invented traction numbers, survey percentages, or user counts.
