# CampusLife 360

> **Money smarter. Attendance clearer. Careers stronger.**  
> Competition-grade prototype for Indian college students (initial context: NM College & SVKM campuses, Vile Parle, Mumbai).

---

## Quick Start (One Command)

Prerequisites: **Node.js 20+**, **pnpm 10+**, and **uv** (manages Python 3.12 automatically).

```bash
cp .env.example .env
pnpm install
pnpm dev
```

- **Web PWA:** `http://localhost:3000`
- **Python AI Service:** `http://127.0.0.1:8000` (`/health`)
- **Zero-key demo:** Works out of the box with local SQLite (`file:./data/campuslife.db`) and clearly labeled demo fallbacks. Add `GEMINI_API_KEY` in `.env` to enable live Gemini Vision/Text calls.

---

## Architecture

```mermaid
flowchart TB
  subgraph Client["Mobile-First PWA (/web: Next.js 15 + React 19 + Tailwind v4)"]
    UI["Bento Dashboard & 5 Pillar Views"]
    SW["Serwist Service Worker (/sw.js)"]
    Geo["Foreground Geolocation + Demo Presence Toggle"]
    Speech["Web Speech API + Typed Answer Fallback"]
  end

  subgraph WebAPI["/web Route Handlers & Pure Domain Engines"]
    AttMath["Deterministic Attendance Math (Vitest)"]
    SplitMath["Deterministic Split & Min-Transfer Engine (Vitest)"]
    SMS["SMS Parser & Account/Balance Redactor"]
    LLM["LLMProvider (Gemini Structured JSON + Fallback)"]
    Repo["Domain-Separated Repositories"]
  end

  subgraph AIService["/ai-service (Python 3.12 + FastAPI, CPU-only)"]
    ATS["Resume ATS Scorer (pypdf/docx + TF-IDF)"]
    Exp["Expense Classifier (Merchant Rules -> TF-IDF)"]
    Risk["Listing Risk Flags (Rules + Logistic Classifier)"]
  end

  Client --> WebAPI
  WebAPI --> AIService
  WebAPI --> Gemini["Google Gemini API (optional)"]
  Repo --> SQLite["Local SQLite via Drizzle ORM (Default)"]
```

---

## Five Pillars & Honesty Guardrails

1. **Smart Attendance (Flagship):**
   - Weekly manual grid or timetable photo upload &rarr; **editable confirmation screen** before saving.
   - **Foreground-only GPS:** Web location only works while the app is open (no background tracking). It prepares *suggested* entries during scheduled class windows and never claims proof of classroom presence.
   - End-of-Day review (swipe or tap) before records update; deterministic Leave-Impact Simulator (`attended / (conducted + planned_missed) * 100`); CSV export.
2. **Campus Split:** Equal & itemized splits, greedy minimal-transfer settle-up, `upi://pay` links & QR codes (*where supported*), polite WhatsApp reminders, confetti on settle-up.
3. **Smart UPI Coach:** Manual quick-add, CSV import, or pasted bank/UPI SMS text (**no automatic bank/UPI access**). Account numbers and balances are redacted before storage. User category corrections create deterministic rules.
4. **AI Career Lab:** PDF/DOCX ATS breakdown, source-grounded bullet rewriter (no fabricated metrics), and 5-question mock interview with Web Speech API + typed fallback (*speech recognition may use browser cloud processing; AI feedback may be imperfect*).
5. **Verified InternHub:** 26 clearly fake demo listings with skill matching, Zero-Fee Policy badge, and *"Flags needing scrutiny"* (never claims listings are guaranteed safe).

---

## Testing & Verification

```bash
pnpm typecheck          # TypeScript strict check
pnpm lint               # ESLint
pnpm test               # Vitest unit tests (attendance-math, split-math, sms-parser, geofence)
pnpm test:ai            # Python pytest (ATS, expense classifier, listing risk)
pnpm --filter web test:e2e   # Playwright end-to-end
pnpm build              # Production Next.js + Serwist PWA build
```

## Reliability & Fallbacks

Every AI path has a deterministic local fallback (Gemini &rarr; demo, Python AI service &rarr; TypeScript scorer),
with per-upstream timeouts, retries, and circuit breakers. See
[`docs/BACKEND-FALLBACK-DESIGN.md`](docs/BACKEND-FALLBACK-DESIGN.md) for the fallback ladder, failure matrix,
and tuning knobs. Health endpoints: `GET /api/health` (deep: DB + AI service + circuits) and
`GET /ready` on the AI service.


---

## Deployment Notes

- **Web (`/web` on Vercel):** Local SQLite (`file:./data/campuslife.db`) **does not persist** across Vercel serverless invocations. For a hosted demo, configure **Supabase Postgres** or **Turso (libSQL)** via `DATABASE_URL` and auth tokens.
- **AI Service (`/ai-service` on Render/Fly):** Deploy using `ai-service/Dockerfile` or `render.yaml`. Note that **Render's free tier spins down after inactivity** and experiences cold starts (~20–40s on first request); `/web` includes graceful fallbacks if `/ai-service` is waking up.
