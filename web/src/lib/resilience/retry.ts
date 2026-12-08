export class TimeoutError extends Error {
  constructor(label: string, timeoutMs: number) {
    super(`${label} timed out after ${timeoutMs}ms`);
    this.name = "TimeoutError";
  }
}

export interface RetryOptions {
  attempts?: number;
  baseDelayMs?: number;
  maxDelayMs?: number;
  jitter?: boolean;
  shouldRetry?: (error: unknown) => boolean;
  onRetry?: (error: unknown, attempt: number, delayMs: number) => void;
  sleepFn?: (ms: number) => Promise<void>;
}

const defaultSleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export function readErrorName(error: unknown): string {
  if (error && typeof error === "object" && "name" in error) {
    return String((error as { name: unknown }).name);
  }
  return "";
}

export function isAbortError(error: unknown): boolean {
  return readErrorName(error) === "AbortError";
}

export function isTimeoutError(error: unknown): boolean {
  return error instanceof TimeoutError || readErrorName(error) === "TimeoutError";
}

export class HttpStatusError extends Error {
  constructor(
    public readonly status: number,
    label = "upstream"
  ) {
    super(`${label} responded with HTTP ${status}`);
    this.name = "HttpStatusError";
  }

  get retryable(): boolean {
    return this.status === 408 || this.status === 429 || this.status >= 500;
  }
}

export function isRetryableUpstreamError(error: unknown): boolean {
  if (isTimeoutError(error) || isAbortError(error)) return true;
  if (error instanceof TypeError) return true;
  if (error instanceof HttpStatusError) return error.retryable;
  return false;
}

export async function withRetry<T>(
  operation: () => Promise<T>,
  options: RetryOptions = {}
): Promise<T> {
  const attempts = Math.max(1, options.attempts ?? 3);
  const baseDelayMs = Math.max(0, options.baseDelayMs ?? 250);
  const maxDelayMs = Math.max(baseDelayMs, options.maxDelayMs ?? 2000);
  const jitter = options.jitter ?? true;
  const sleep = options.sleepFn ?? defaultSleep;
  const shouldRetry = options.shouldRetry ?? (() => true);

  let lastError: unknown;
  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    try {
      return await operation();
    } catch (error) {
      lastError = error;
      if (attempt === attempts || !shouldRetry(error)) break;
      const exponential = Math.min(maxDelayMs, baseDelayMs * 2 ** (attempt - 1));
      const delayMs = jitter ? Math.round(Math.random() * exponential) : exponential;
      options.onRetry?.(error, attempt, delayMs);
      if (delayMs > 0) await sleep(delayMs);
    }
  }
  throw lastError;
}

export function withTimeout<T>(
  operation: Promise<T>,
  timeoutMs: number,
  label = "operation"
): Promise<T> {
  if (!Number.isFinite(timeoutMs) || timeoutMs <= 0) return operation;

  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new TimeoutError(label, timeoutMs)), timeoutMs);
    operation.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error) => {
        clearTimeout(timer);
        reject(error);
      }
    );
  });
}
