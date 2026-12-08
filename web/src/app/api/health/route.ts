import { NextResponse } from "next/server";
import { ensureDbReady, sqliteClient } from "@/db";
import { getAiServiceHealth } from "@/lib/resilience/ai-service-client";
import { getCircuitSnapshots } from "@/lib/resilience/circuit-breaker";
import { logEvent } from "@/lib/resilience/logger";

export const dynamic = "force-dynamic";

async function checkDatabase(): Promise<{ ok: boolean; reason?: string }> {
  try {
    await ensureDbReady();
    await sqliteClient.execute("SELECT 1");
    return { ok: true };
  } catch (error) {
    logEvent("error", "health.database_unavailable", {
      error_name: error instanceof Error ? error.name : typeof error,
    });
    return { ok: false, reason: "unavailable" };
  }
}

export async function GET() {
  const [database, aiService] = await Promise.all([checkDatabase(), getAiServiceHealth()]);
  const llmMode = process.env.GEMINI_API_KEY?.trim() ? "gemini" : "demo_fallback";
  const status = !database.ok ? "error" : aiService.ok ? "ok" : "degraded";

  return NextResponse.json(
    {
      status,
      service: "campuslife360-web",
      checks: {
        database: database.ok
          ? { status: "ok" }
          : { status: "unavailable", reason: database.reason },
        aiService: aiService.ok
          ? { status: "ok", latencyMs: aiService.latencyMs }
          : { status: "unavailable", reason: aiService.reason },
        llm: { mode: llmMode, fallback: "deterministic" },
      },
      circuits: getCircuitSnapshots(),
      timestamp: new Date().toISOString(),
    },
    {
      status: database.ok ? 200 : 503,
      headers: { "cache-control": "no-store" },
    }
  );
}
