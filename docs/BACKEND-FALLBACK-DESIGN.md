# Backend Reliability & Fallback Design

CampusLife 360 keeps every pillar usable when an upstream dependency is slow, down, or
returning garbage. The rule: **the web app is the product; AI is an enhancement**. Every
AI call has a deterministic, local fallback so a demo never shows a dead screen.

## 1. Fallback ladder

```mermaid
flowchart TB
  subgraph Web["Next.js route handler (withApiHandler)"]
    Req["Request + request-id"] --> TryLLM{"Gemini configured?"}
    TryLLM -->|yes| Breaker{"LLM circuit closed?"}
    Breaker -->|yes| Gemini["Gemini structured JSON\n(timeout + 1 retry)"]
    Gemini -->|valid Zod output| OK["Return gemini result"]
    Gemini -->|error / invalid JSON / timeout| DegradeLLM["ResilientLLMProvider\nmark degraded + reason"]
    Breaker -->|no, open| DegradeLLM
    TryLLM -->|no| Demo["DemoFallbackLLMProvider"]
    DegradeLLM --> Demo
  end

  subgraph AI["Python AI service (FastAPI)"]
    AReq["POST /ats-score, /classify-expense"] --> ABreaker{"AI circuit closed?"}
    ABreaker -->|yes| Fetch["fetch with timeout + retry"]
    Fetch -->|2xx + Zod valid| AOK["Return ai_service data"]
    Fetch -->|5xx / timeout / invalid| AFail["UpstreamResult ok:false"]
    ABreaker -->|open| AFail
  end

  subgraph Local["Local deterministic fallbacks (always available)"]
    TSFallback["TypeScript ATS scorer\nfallbackAtsScore()"]
    Tesseract["Tesseract heuristic\ntimetable parser"]
    Rules["Merchant rules / category 'other'"]
    Demo
  end

  AOK --> Save["Persist + respond"]
  OK --> Save
  AFail --> TSFallback
  AFail --> Rules
  DegradeLLM --> Tesseract
  TSFallback --> Save
  Rules --> Save
  Tesseract --> Save
```

Each tier is strictly cheaper and always available: **Gemini → Tesseract heuristic → demo
data** for timetable extraction, and **Python AI service → TypeScript scorer** for ATS and
expense classification. Responses carry `sourceMode`, `degraded`, `fallbackReason`, and a
disclosure string so the UI can stay honest about what produced the result.

## 2. Failure modes and behavior

| Failure | Detection | Behavior | User-visible result |
| --- | --- | --- | --- |
| Gemini missing key | env check | Demo provider selected at construction | `sourceMode: "demo_fallback"` + disclosure |
| Gemini timeout | SDK `httpOptions.timeout` + guard timer | 1 retry, then `degraded` fallback marked `timeout` | Editable demo data / local rewrite |
| Gemini invalid JSON | Zod schema validation | Retry once, then fallback marked `invalid_json` / `schema_mismatch` | Deterministic fallback |
| Gemini repeated failure | Circuit breaker (3 consecutive) | Open 30 s; requests short-circuit to fallback | Instant fallback, `circuit_open` |
| AI service cold start / down | 4 s timeout (10 s file), 1 retry | Return `ok:false`, use TS scorer | `sourceMode: "ts_fallback"` |
| AI service bad payload | Zod validation on response | Reject, no retry, TS fallback | `sourceMode: "ts_fallback"` |
| AI service repeated failure | Circuit breaker (3 consecutive) | Open 20 s; classification returns `other` instantly | Flowers not blocked |
| SQLite locked | WAL + `busy_timeout=5000` + init retry ×3 | Requests wait instead of failing | Normal response |
| DB truly unavailable | health check `SELECT 1` | `/api/health` returns 503, routes return JSON 500 with request id | "Please retry" |
| Unknown route error | `withApiHandler` | Structured log + `{ error, code, requestId }` | Consistent JSON, no HTML error page |

## 3. Budgets and configuration

All defaults are safe for the zero-key demo; override via env.

| Variable | Default | Purpose |
| --- | --- | --- |
| `AI_SERVICE_TIMEOUT_MS` | `4000` | Per-attempt timeout for ATS JSON |
| `AI_SERVICE_FILE_TIMEOUT_MS` | `10000` | Per-attempt timeout for PDF/DOCX upload |
| `AI_SERVICE_CLASSIFY_TIMEOUT_MS` | `1500` | Keep expense add snappy |
| `AI_SERVICE_RETRY_ATTEMPTS` | `2` | Total attempts for ATS |
| `AI_SERVICE_CIRCUIT_FAILURE_THRESHOLD` | `3` | Consecutive final failures before open |
| `AI_SERVICE_CIRCUIT_RESET_MS` | `20000` | Open duration before half-open probe |
| `LLM_TEXT_TIMEOUT_MS` | `15000` | Gemini text timeout |
| `LLM_VISION_TIMEOUT_MS` | `30000` | Gemini vision timeout |
| `LLM_RETRY_ATTEMPTS` | `2` | Total Gemini attempts |
| `LLM_CIRCUIT_FAILURE_THRESHOLD` | `3` | Consecutive final failures before open |
| `LLM_CIRCUIT_RESET_MS` | `30000` | Open duration before half-open probe |
| `LOG_LEVEL` | `debug` (dev) / `info` (prod) | Structured JSON log threshold |
| `CORS_ORIGINS` | localhost:3000 | AI-service allowed origins (comma separated) |
| `MAX_UPLOAD_BYTES` | `10485760` | AI-service upload cap (10 MB) |

## 4. Circuit breaker semantics

- `closed`: normal traffic; every final failure increments a consecutive counter.
- `open`: after `failureThreshold` consecutive final failures, reject immediately with
  `CircuitOpenError`; callers fall back without touching the network.
- `half_open`: after `resetTimeoutMs`, allow exactly one probe. Success closes the
  circuit and resets the counter; failure re-opens it.
- Retries happen **inside** the breaker operation, so the breaker counts final outcomes,
  not individual attempts.
- State lives in module memory (global registry, hot-reload safe). In a multi-instance
  deployment each instance keeps its own breaker; this is intentional — it is a local
  load-shedding guard, not a global rate limiter.

## 5. Health and readiness

| Endpoint | Meaning | Status codes |
| --- | --- | --- |
| `GET /api/health` (web) | DB initialized + `SELECT 1`, AI service ping, LLM mode, circuit snapshots | `200` ok/degraded, `503` DB down |
| `GET /health` (AI service) | Process liveness only | Always `200` |
| `GET /ready` (AI service) | Warms the classifier and runs a scoring pass | `200` ready, `503` dependencies broken |

`status: "degraded"` means the product still works through fallbacks (for example, the
Python service is cold-starting). `status: "error"` means the data layer is unavailable.

## 6. Observability

- Every route response includes `x-request-id`; inbound `x-request-id` is honored.
- The web emits single-line JSON logs: `api.unhandled_error`, `api.request_failed`,
  `ai_service.degraded`, `llm.degraded`, `db.init_retry`, `db.pragma_failed`.
- The AI service emits `request_completed`, `resume_extract_failed`,
  `unhandled_error`, `readiness_check_failed`, and echoes `x-response-time-ms`.
- Errors never log request bodies or SMS/bank content; only identifiers, timings, and
  error classes are recorded.
