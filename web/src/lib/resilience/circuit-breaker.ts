export type CircuitState = "closed" | "open" | "half_open";

export class CircuitOpenError extends Error {
  constructor(public readonly breakerName: string) {
    super(`Circuit "${breakerName}" is open; upstream calls are short-circuited`);
    this.name = "CircuitOpenError";
  }
}

export interface CircuitBreakerOptions {
  failureThreshold: number;
  resetTimeoutMs: number;
  now?: () => number;
}

export interface CircuitSnapshot {
  name: string;
  state: CircuitState;
  consecutiveFailures: number;
  openedAt: number | null;
}

export class CircuitBreaker {
  private state: CircuitState = "closed";
  private consecutiveFailures = 0;
  private openedAt: number | null = null;
  private probeInFlight = false;

  constructor(
    public readonly name: string,
    private readonly options: CircuitBreakerOptions
  ) {}

  private now(): number {
    return this.options.now ? this.options.now() : Date.now();
  }

  private maybeHalfOpen(): void {
    if (this.state !== "open" || this.openedAt === null) return;
    if (this.now() - this.openedAt >= this.options.resetTimeoutMs) {
      this.state = "half_open";
      this.probeInFlight = false;
    }
  }

  canAttempt(): boolean {
    this.maybeHalfOpen();
    if (this.state === "closed") return true;
    if (this.state === "open") return false;
    return !this.probeInFlight;
  }

  async execute<T>(operation: () => Promise<T>): Promise<T> {
    if (!this.canAttempt()) {
      throw new CircuitOpenError(this.name);
    }

    const isProbe = this.state === "half_open";
    if (isProbe) this.probeInFlight = true;

    try {
      const result = await operation();
      this.consecutiveFailures = 0;
      this.state = "closed";
      this.openedAt = null;
      this.probeInFlight = false;
      return result;
    } catch (error) {
      this.consecutiveFailures += 1;
      this.probeInFlight = false;
      if (isProbe || this.consecutiveFailures >= this.options.failureThreshold) {
        this.state = "open";
        this.openedAt = this.now();
      }
      throw error;
    }
  }

  snapshot(): CircuitSnapshot {
    this.maybeHalfOpen();
    return {
      name: this.name,
      state: this.state,
      consecutiveFailures: this.consecutiveFailures,
      openedAt: this.openedAt,
    };
  }
}

interface Registry {
  breakers: Map<string, CircuitBreaker>;
}

const REGISTRY_KEY = "__campuslife360_circuit_breakers__";

function getRegistry(): Registry {
  const globalWithRegistry = globalThis as typeof globalThis & {
    [REGISTRY_KEY]?: Registry;
  };
  if (!globalWithRegistry[REGISTRY_KEY]) {
    globalWithRegistry[REGISTRY_KEY] = { breakers: new Map() };
  }
  return globalWithRegistry[REGISTRY_KEY];
}

export function getCircuitBreaker(name: string, options: CircuitBreakerOptions): CircuitBreaker {
  const registry = getRegistry();
  const existing = registry.breakers.get(name);
  if (existing) return existing;
  const breaker = new CircuitBreaker(name, options);
  registry.breakers.set(name, breaker);
  return breaker;
}

export function getCircuitSnapshots(): CircuitSnapshot[] {
  return Array.from(getRegistry().breakers.values()).map((breaker) => breaker.snapshot());
}

export function resetAllCircuitBreakers(): void {
  getRegistry().breakers.clear();
}
