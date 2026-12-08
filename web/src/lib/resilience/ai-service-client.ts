import { z } from "zod";
import { CircuitOpenError, getCircuitBreaker } from "./circuit-breaker";
import { logEvent } from "./logger";
import { HttpStatusError, isRetryableUpstreamError, isTimeoutError, withRetry } from "./retry";

export const AiAtsScoreSchema = z.object({
  overall_score: z.number().int().min(0).max(100),
  keywords_score: z.number().int().min(0).max(100),
  structure_score: z.number().int().min(0).max(100),
  relevance_score: z.number().int().min(0).max(100),
  matched_keywords: z.array(z.string()),
  missing_keywords: z.array(z.string()),
  extracted_text: z.string().optional(),
});

export type AiAtsScore = z.infer<typeof AiAtsScoreSchema>;

export const AiExpenseClassificationSchema = z.object({
  category: z.string().min(1),
  method: z.string(),
  confidence: z.number().min(0).max(1),
});

export type AiExpenseClassification = z.infer<typeof AiExpenseClassificationSchema>;

export type UpstreamResult<T> = { ok: true; data: T } | { ok: false; reason: string };

export interface AiCallOptions {
  requestId?: string;
}

const BREAKER_NAME = "ai-service";

function envInt(name: string, fallback: number): number {
  const raw = Number.parseInt(process.env[name] ?? "", 10);
  return Number.isFinite(raw) && raw > 0 ? raw : fallback;
}

function aiServiceUrl(): string {
  return (process.env.AI_SERVICE_URL ?? "http://127.0.0.1:8000").replace(/\/+$/, "");
}

function breaker() {
  return getCircuitBreaker(BREAKER_NAME, {
    failureThreshold: envInt("AI_SERVICE_CIRCUIT_FAILURE_THRESHOLD", 3),
    resetTimeoutMs: envInt("AI_SERVICE_CIRCUIT_RESET_MS", 20000),
  });
}

function describeFailure(error: unknown): string {
  if (error instanceof CircuitOpenError) return "circuit_open";
  if (isTimeoutError(error)) return "timeout";
  if (error instanceof HttpStatusError) return `http_${error.status}`;
  if (error instanceof z.ZodError) return "invalid_response";
  if (error instanceof SyntaxError) return "invalid_response";
  return "unreachable";
}

async function requestUpstream<T>(params: {
  path: string;
  init: RequestInit;
  schema: z.ZodType<T>;
  timeoutMs: number;
  attempts: number;
  options?: AiCallOptions;
}): Promise<UpstreamResult<T>> {
  const url = `${aiServiceUrl()}${params.path}`;
  const headers = new Headers(params.init.headers);
  if (params.options?.requestId) headers.set("x-request-id", params.options.requestId);

  try {
    const data = await breaker().execute(() =>
      withRetry(
        async () => {
          const response = await fetch(url, {
            ...params.init,
            headers,
            cache: "no-store",
            signal: AbortSignal.timeout(params.timeoutMs),
          });
          if (!response.ok) {
            throw new HttpStatusError(response.status, "ai-service");
          }
          return params.schema.parse(await response.json());
        },
        {
          attempts: params.attempts,
          baseDelayMs: 250,
          maxDelayMs: 1500,
          shouldRetry: isRetryableUpstreamError,
        }
      )
    );
    return { ok: true, data };
  } catch (error) {
    const reason = describeFailure(error);
    logEvent("warn", "ai_service.degraded", {
      path: params.path,
      reason,
      request_id: params.options?.requestId,
    });
    return { ok: false, reason };
  }
}

export async function fetchAtsScoreText(
  resumeText: string,
  jobDescription: string,
  options?: AiCallOptions
): Promise<UpstreamResult<AiAtsScore>> {
  return requestUpstream({
    path: "/ats-score",
    init: {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        resume_text: resumeText,
        job_description: jobDescription,
      }),
    },
    schema: AiAtsScoreSchema,
    timeoutMs: envInt("AI_SERVICE_TIMEOUT_MS", 4000),
    attempts: envInt("AI_SERVICE_RETRY_ATTEMPTS", 2),
    options,
  });
}

export async function fetchAtsScoreFile(
  file: File,
  jobDescription: string,
  options?: AiCallOptions
): Promise<UpstreamResult<AiAtsScore>> {
  const forward = new FormData();
  forward.append("file", file);
  forward.append("job_description", jobDescription);

  return requestUpstream({
    path: "/ats-score-file",
    init: { method: "POST", body: forward },
    schema: AiAtsScoreSchema,
    timeoutMs: envInt("AI_SERVICE_FILE_TIMEOUT_MS", 10000),
    attempts: 1,
    options,
  });
}

export async function fetchExpenseClassification(
  merchant: string,
  note: string,
  options?: AiCallOptions
): Promise<UpstreamResult<AiExpenseClassification>> {
  return requestUpstream({
    path: "/classify-expense",
    init: {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ merchant, note }),
    },
    schema: AiExpenseClassificationSchema,
    timeoutMs: envInt("AI_SERVICE_CLASSIFY_TIMEOUT_MS", 1500),
    attempts: 1,
    options,
  });
}

export interface AiServiceHealth {
  ok: boolean;
  latencyMs: number | null;
  reason?: string;
}

export async function getAiServiceHealth(): Promise<AiServiceHealth> {
  const startedAt = Date.now();
  try {
    const response = await fetch(`${aiServiceUrl()}/health`, {
      cache: "no-store",
      signal: AbortSignal.timeout(envInt("AI_SERVICE_HEALTH_TIMEOUT_MS", 1500)),
    });
    return {
      ok: response.ok,
      latencyMs: Date.now() - startedAt,
      ...(response.ok ? {} : { reason: `http_${response.status}` }),
    };
  } catch (error) {
    return {
      ok: false,
      latencyMs: Date.now() - startedAt,
      reason: describeFailure(error),
    };
  }
}
