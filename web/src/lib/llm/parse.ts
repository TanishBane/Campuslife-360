import { z } from "zod";

export type LLMResponseFailure = "empty_response" | "invalid_json" | "schema_mismatch";

export class LLMResponseError extends Error {
  constructor(public readonly reason: LLMResponseFailure) {
    super(`LLM response rejected: ${reason}`);
    this.name = "LLMResponseError";
  }
}

export function parseStructured<T extends z.ZodTypeAny>(
  text: string | null | undefined,
  schema: T
): z.output<T> {
  const trimmed = (text ?? "").trim();
  const withoutFence = trimmed
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/, "")
    .trim();

  if (!withoutFence) throw new LLMResponseError("empty_response");

  let parsed: unknown;
  try {
    parsed = JSON.parse(withoutFence);
  } catch {
    throw new LLMResponseError("invalid_json");
  }

  const result = schema.safeParse(parsed);
  if (!result.success) throw new LLMResponseError("schema_mismatch");
  return result.data;
}
