import { cn } from "@/lib/utils";

export interface SkeletonCardProps {
  lines?: number;
  hasHeader?: boolean;
  hasMetric?: boolean;
  className?: string;
}

/**
 * Layout-preserving loading placeholder that respects prefers-reduced-motion.
 */
export function SkeletonCard({
  lines = 3,
  hasHeader = true,
  hasMetric = false,
  className,
}: SkeletonCardProps) {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="Loading content"
      className={cn("surface-card rounded-xl p-5", className)}
    >
      {hasHeader && (
        <div className="flex items-center gap-3">
          <div className="skeleton-pulse h-8 w-8 shrink-0 rounded-lg bg-[var(--bg-muted)]" />
          <div className="flex-1 space-y-2">
            <div className="skeleton-pulse h-3.5 w-1/3 rounded bg-[var(--bg-muted)]" />
            <div className="skeleton-pulse h-3 w-1/2 rounded bg-[var(--bg-muted)]" />
          </div>
        </div>
      )}

      {hasMetric && (
        <div className="mt-5 space-y-2">
          <div className="skeleton-pulse h-7 w-28 rounded-md bg-[var(--bg-muted)]" />
          <div className="skeleton-pulse h-1.5 w-full rounded-full bg-[var(--bg-muted)]" />
        </div>
      )}

      <div className="mt-4 space-y-2.5">
        {Array.from({ length: lines }).map((_, idx) => (
          <div
            key={idx}
            className={cn(
              "skeleton-pulse h-3 rounded bg-[var(--bg-muted)]",
              idx === lines - 1 ? "w-2/3" : "w-full"
            )}
          />
        ))}
      </div>
      <span className="sr-only">Loading...</span>
    </div>
  );
}
