---
name: qa-browser-verification
description: End-of-phase real-browser verification checklist using browser subagent or Playwright at 360px mobile and 1440px desktop viewports.
---

# QA Browser Verification Checklist

Before declaring any build phase complete:
1. Start the app (`pnpm dev` or production `pnpm build && pnpm start`) and confirm `/api/health` and AI service `/health` respond `200 OK`.
2. Open the live app in a real browser at **360x800 (Android mobile)** and **1440x900 (desktop projector)**.
3. Verify **zero** uncaught page errors or console errors, and no horizontal overflow (`scrollWidth <= innerWidth`) at 360px.
4. Exercise the phase's primary user flows end-to-end (including Light/Dark theme toggle and Demo Mode controls).
5. Capture screenshots of key screens and attach/inspect them before reporting completion.
