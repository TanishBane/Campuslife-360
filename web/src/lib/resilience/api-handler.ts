import { NextRequest, NextResponse } from "next/server";
import { logEvent } from "./logger";

export class HttpError extends Error {
  constructor(
    public readonly status: number,
    message: string,
    public readonly code = "request_failed",
    public readonly details?: unknown
  ) {
    super(message);
    this.name = "HttpError";
  }
}

export interface RouteContext<P = Record<string, string>> {
  params: Promise<P>;
  requestId: string;
}

type Handler<P> = (request: NextRequest, context: RouteContext<P>) => Promise<Response>;

function clientRequestId(request: NextRequest): string | null {
  const header = request.headers.get("x-request-id")?.trim();
  if (!header) return null;
  return header.slice(0, 64);
}

export function withApiHandler<P = Record<string, string>>(handler: Handler<P>) {
  return async (request: NextRequest, routeContext: { params: Promise<P> }): Promise<Response> => {
    const requestId = clientRequestId(request) ?? crypto.randomUUID();
    const startedAt = Date.now();
    const path = request.nextUrl?.pathname ?? request.url;

    try {
      const response = await handler(request, {
        params: routeContext?.params ?? Promise.resolve({} as P),
        requestId,
      });
      response.headers.set("x-request-id", requestId);
      return response;
    } catch (error) {
      const durationMs = Date.now() - startedAt;

      if (error instanceof SyntaxError) {
        logEvent("warn", "api.invalid_json", {
          request_id: requestId,
          method: request.method,
          path,
          duration_ms: durationMs,
        });
        return NextResponse.json(
          { error: "Request body must be valid JSON.", code: "invalid_json", requestId },
          { status: 400, headers: { "x-request-id": requestId } }
        );
      }

      if (error instanceof HttpError) {
        logEvent("warn", "api.request_failed", {
          request_id: requestId,
          method: request.method,
          path,
          status: error.status,
          code: error.code,
          duration_ms: durationMs,
        });
        return NextResponse.json(
          {
            error: error.message,
            code: error.code,
            requestId,
            ...(error.details === undefined ? {} : { details: error.details }),
          },
          { status: error.status, headers: { "x-request-id": requestId } }
        );
      }

      logEvent("error", "api.unhandled_error", {
        request_id: requestId,
        method: request.method,
        path,
        duration_ms: durationMs,
        error_name: error instanceof Error ? error.name : typeof error,
        error_message: error instanceof Error ? error.message : String(error),
      });

      return NextResponse.json(
        {
          error: "Something went wrong. Please retry.",
          code: "internal_error",
          requestId,
        },
        { status: 500, headers: { "x-request-id": requestId } }
      );
    }
  };
}

export function parseJsonBody<T>(
  schema: {
    safeParse: (
      input: unknown
    ) => { success: true; data: T } | { success: false; error: { flatten: () => unknown } };
  },
  body: unknown
): T {
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    throw new HttpError(400, "Invalid request payload.", "invalid_request", parsed.error.flatten());
  }
  return parsed.data;
}
