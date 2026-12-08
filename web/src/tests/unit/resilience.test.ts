import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DemoFallbackLLMProvider } from "@/lib/llm/fallback";
import { parseStructured, LLMResponseError } from "@/lib/llm/parse";
import type { LLMProvider } from "@/lib/llm/provider";
import { ResilientLLMProvider } from "@/lib/llm/resilient";
import { TimetableExtractionSchema } from "@/lib/llm/schemas";
import { fetchAtsScoreText } from "@/lib/resilience/ai-service-client";
import {
  CircuitBreaker,
  CircuitOpenError,
  resetAllCircuitBreakers,
} from "@/lib/resilience/circuit-breaker";
import { TimeoutError, withRetry, withTimeout } from "@/lib/resilience/retry";

const noSleep = async () => {};

const validAtsPayload = {
  overall_score: 72,
  keywords_score: 80,
  structure_score: 60,
  relevance_score: 70,
  matched_keywords: ["python", "sql"],
  missing_keywords: ["docker"],
};

describe("withRetry", () => {
  it("retries transient failures and eventually succeeds", async () => {
    let calls = 0;
    const result = await withRetry(
      async () => {
        calls += 1;
        if (calls < 3) throw new Error("transient");
        return "ok";
      },
      { attempts: 3, jitter: false, sleepFn: noSleep }
    );

    expect(result).toBe("ok");
    expect(calls).toBe(3);
  });

  it("stops immediately when the error is not retryable", async () => {
    let calls = 0;
    await expect(
      withRetry(
        async () => {
          calls += 1;
          throw new Error("permanent");
        },
        { attempts: 3, jitter: false, sleepFn: noSleep, shouldRetry: () => false }
      )
    ).rejects.toThrow("permanent");

    expect(calls).toBe(1);
  });

  it("rejects with the last error after exhausting attempts", async () => {
    let calls = 0;
    await expect(
      withRetry(
        async () => {
          calls += 1;
          throw new Error(`fail-${calls}`);
        },
        { attempts: 2, jitter: false, sleepFn: noSleep }
      )
    ).rejects.toThrow("fail-2");

    expect(calls).toBe(2);
  });
});

describe("withTimeout", () => {
  it("rejects a hanging operation with TimeoutError", async () => {
    await expect(withTimeout(new Promise(() => {}), 5, "hang")).rejects.toBeInstanceOf(
      TimeoutError
    );
  });

  it("resolves fast operations without changing the value", async () => {
    await expect(withTimeout(Promise.resolve(42), 50, "fast")).resolves.toBe(42);
  });
});

describe("CircuitBreaker", () => {
  it("opens after the failure threshold and rejects without invoking the operation", async () => {
    let now = 0;
    let calls = 0;
    const breaker = new CircuitBreaker("test", {
      failureThreshold: 2,
      resetTimeoutMs: 1000,
      now: () => now,
    });

    const failing = async () => {
      calls += 1;
      throw new Error("boom");
    };

    await expect(breaker.execute(failing)).rejects.toThrow("boom");
    await expect(breaker.execute(failing)).rejects.toThrow("boom");
    expect(breaker.snapshot().state).toBe("open");

    await expect(breaker.execute(failing)).rejects.toBeInstanceOf(CircuitOpenError);
    expect(calls).toBe(2);

    now = 1001;
    await expect(breaker.execute(async () => "recovered")).resolves.toBe("recovered");
    expect(breaker.snapshot().state).toBe("closed");
  });
});

describe("ai-service client", () => {
  beforeEach(() => {
    vi.stubEnv("LOG_LEVEL", "error");
    resetAllCircuitBreakers();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    resetAllCircuitBreakers();
  });

  it("returns validated data when the upstream responds correctly", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response(JSON.stringify(validAtsPayload), { status: 200 }))
    );

    const result = await fetchAtsScoreText("python sql", "python sql intern");
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.overall_score).toBe(72);
    }
  });

  it("returns a degraded result instead of throwing on invalid payloads", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response(JSON.stringify({ nonsense: true }), { status: 200 }))
    );

    const result = await fetchAtsScoreText("python sql", "python sql intern");
    expect(result).toEqual({ ok: false, reason: "invalid_response" });
  });

  it("short-circuits with circuit_open after repeated upstream failures", async () => {
    const failingFetch = vi.fn(async () => {
      throw new TypeError("fetch failed");
    });
    vi.stubGlobal("fetch", failingFetch);

    await fetchAtsScoreText("a", "b");
    await fetchAtsScoreText("a", "b");
    await fetchAtsScoreText("a", "b");

    const callsBeforeTrip = failingFetch.mock.calls.length;
    const result = await fetchAtsScoreText("a", "b");

    expect(result).toEqual({ ok: false, reason: "circuit_open" });
    expect(failingFetch.mock.calls.length).toBe(callsBeforeTrip);
  });
});

describe("resilient LLM provider", () => {
  beforeEach(() => {
    vi.stubEnv("LOG_LEVEL", "error");
    vi.stubEnv("LLM_RETRY_ATTEMPTS", "1");
    resetAllCircuitBreakers();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    resetAllCircuitBreakers();
  });

  it("falls back deterministically when the primary provider fails", async () => {
    const failing: LLMProvider = {
      extractTimetable: async () => {
        throw new Error("gemini down");
      },
      rewriteResumeBullet: async () => {
        throw new Error("gemini down");
      },
      evaluateMockInterview: async () => {
        throw new Error("gemini down");
      },
    };

    const provider = new ResilientLLMProvider(failing, new DemoFallbackLLMProvider());
    const result = await provider.rewriteResumeBullet({
      bullet: "Built a dashboard",
      jobDescription: "Data intern with python and sql",
      sourceResumeText: "Built a dashboard in python",
    });

    expect(result.sourceMode).toBe("demo_fallback");
    expect(result.degraded).toBe(true);
    expect(result.fallbackReason).toBe("upstream_error");
    expect(result.disclosure).toContain("deterministic fallback");
  });
});

describe("parseStructured", () => {
  it("accepts fenced JSON and validates it with Zod", () => {
    const parsed = parseStructured(
      '```json\n{"slots":[{"subjectCode":"CS1","subjectName":"DBMS","weekday":1,"startTime":"09:00","endTime":"10:00","room":"R1"}],"warnings":[]}\n```',
      TimetableExtractionSchema
    );
    expect(parsed.slots).toHaveLength(1);
  });

  it("throws a typed error for invalid JSON", () => {
    expect(() => parseStructured("not json", TimetableExtractionSchema)).toThrow(LLMResponseError);
  });
});
