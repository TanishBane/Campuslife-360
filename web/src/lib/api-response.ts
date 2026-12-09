import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details?: unknown;

  constructor(status: number, code: string, message: string, details?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export class BadRequestError extends ApiError {
  constructor(message: string, details?: unknown) {
    super(400, "BAD_REQUEST", message, details);
  }
}

export class NotFoundError extends ApiError {
  constructor(message: string, details?: unknown) {
    super(404, "NOT_FOUND", message, details);
  }
}

export class UnprocessableError extends ApiError {
  constructor(message: string, code = "UNPROCESSABLE_ENTITY", details?: unknown) {
    super(422, code, message, details);
  }
}

export class ServiceUnavailableError extends ApiError {
  constructor(message: string, details?: unknown) {
    super(503, "SERVICE_UNAVAILABLE", message, details);
  }
}

function formatZodIssues(err: z.ZodError): string {
  const flat = err.flatten();
  const fieldMsgs = Object.entries(flat.fieldErrors)
    .flatMap(([field, msgs]) =>
      Array.isArray(msgs) ? msgs.map((m) => `${field}: ${m}`) : []
    )
    .filter(Boolean);
  const allMsgs = [...flat.formErrors, ...fieldMsgs];
  return allMsgs.length > 0 ? allMsgs.slice(0, 3).join("; ") : "Invalid request payload";
}

export async function parseJsonBody<TSchema extends z.ZodTypeAny>(
  request: NextRequest,
  schema: TSchema
): Promise<z.infer<TSchema>> {
  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    throw new ApiError(400, "INVALID_JSON", "Request body must be valid JSON.");
  }

  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    throw new ApiError(
      400,
      "VALIDATION_ERROR",
      formatZodIssues(parsed.error),
      parsed.error.flatten()
    );
  }
  return parsed.data as z.infer<TSchema>;
}

export function apiErrorResponse(err: unknown): NextResponse {
  if (err instanceof ApiError) {
    const payload: Record<string, unknown> = {
      error: err.message,
      code: err.code,
    };
    if (err.details !== undefined) {
      payload.details = err.details;
    }
    return NextResponse.json(payload, { status: err.status });
  }

  console.error("[API Error]", err);
  return NextResponse.json(
    {
      error: "Internal server error",
      code: "INTERNAL_ERROR",
    },
    { status: 500 }
  );
}
