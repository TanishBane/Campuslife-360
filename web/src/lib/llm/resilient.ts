import { DemoFallbackLLMProvider } from "./fallback";
import { LLMResponseError } from "./parse";
import type { LLMProvider } from "./provider";
import type {
  BulletRewriteResult,
  InterviewRubricResult,
  ProviderResponse,
  TimetableExtractionResult,
} from "./schemas";
import { CircuitOpenError, getCircuitBreaker } from "@/lib/resilience/circuit-breaker";
import { logEvent } from "@/lib/resilience/logger";
import { isTimeoutError, withRetry, withTimeout } from "@/lib/resilience/retry";

const BREAKER_NAME = "gemini";

function envInt(name: string, fallback: number): number {
  const raw = Number.parseInt(process.env[name] ?? "", 10);
  return Number.isFinite(raw) && raw > 0 ? raw : fallback;
}

function failureReason(error: unknown): string {
  if (error instanceof CircuitOpenError) return "circuit_open";
  if (isTimeoutError(error)) return "timeout";
  if (error instanceof LLMResponseError) return error.reason;
  return "upstream_error";
}

export class ResilientLLMProvider implements LLMProvider {
  constructor(
    private readonly primary: LLMProvider,
    private readonly fallback: LLMProvider = new DemoFallbackLLMProvider()
  ) {}

  private async run<T>(
    operation: string,
    timeoutEnv: string,
    defaultTimeoutMs: number,
    primaryCall: () => Promise<ProviderResponse<T>>,
    fallbackCall: () => Promise<ProviderResponse<T>>
  ): Promise<ProviderResponse<T>> {
    const timeoutMs = envInt(timeoutEnv, defaultTimeoutMs);
    const breaker = getCircuitBreaker(BREAKER_NAME, {
      failureThreshold: envInt("LLM_CIRCUIT_FAILURE_THRESHOLD", 3),
      resetTimeoutMs: envInt("LLM_CIRCUIT_RESET_MS", 30000),
    });

    try {
      return await breaker.execute(() =>
        withRetry(() => withTimeout(primaryCall(), timeoutMs + 2000, operation), {
          attempts: envInt("LLM_RETRY_ATTEMPTS", 2),
          baseDelayMs: 400,
          maxDelayMs: 1500,
        })
      );
    } catch (error) {
      const reason = failureReason(error);
      logEvent("warn", "llm.degraded", { operation, reason });
      const fallbackResponse = await fallbackCall();
      return {
        ...fallbackResponse,
        degraded: true,
        fallbackReason: reason,
        disclosure: `${fallbackResponse.disclosure} Live AI unavailable (${reason}); deterministic fallback used.`,
      };
    }
  }

  extractTimetable(
    imageBase64: string,
    mimeType: string
  ): Promise<ProviderResponse<TimetableExtractionResult>> {
    return this.run(
      "extract_timetable",
      "LLM_VISION_TIMEOUT_MS",
      30000,
      () => this.primary.extractTimetable(imageBase64, mimeType),
      () => this.fallback.extractTimetable(imageBase64, mimeType)
    );
  }

  rewriteResumeBullet(params: {
    bullet: string;
    jobDescription: string;
    sourceResumeText: string;
  }): Promise<ProviderResponse<BulletRewriteResult>> {
    return this.run(
      "rewrite_resume_bullet",
      "LLM_TEXT_TIMEOUT_MS",
      15000,
      () => this.primary.rewriteResumeBullet(params),
      () => this.fallback.rewriteResumeBullet(params)
    );
  }

  evaluateMockInterview(params: {
    role: string;
    question: string;
    answer: string;
  }): Promise<ProviderResponse<InterviewRubricResult>> {
    return this.run(
      "evaluate_mock_interview",
      "LLM_TEXT_TIMEOUT_MS",
      15000,
      () => this.primary.evaluateMockInterview(params),
      () => this.fallback.evaluateMockInterview(params)
    );
  }
}
