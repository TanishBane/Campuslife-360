import { Database, FlaskConical } from "lucide-react";
import { StatusPill, type SemanticStatus } from "@/components/shared/StatusPill";
import { cn } from "@/lib/utils";

export { StatusPill };

export function DemoDataBadge({
  className,
  label = "Demo data",
}: {
  className?: string;
  label?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-muted)] px-2 py-1 text-xs font-medium text-[var(--text-secondary)] whitespace-nowrap",
        className
      )}
    >
      <Database className="h-3.5 w-3.5 shrink-0 text-[var(--accent-bg)]" strokeWidth={1.75} aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}

export function PrototypeBadge({
  className,
  label = "Prototype - features are proposed, not production-validated",
}: {
  className?: string;
  label?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-md border border-amber-600/25 bg-amber-500/10 px-2.5 py-1 text-xs font-medium text-amber-800 dark:border-[#fbbf24]/25 dark:bg-[#fbbf24]/10 dark:text-[#fbbf24]",
        className
      )}
    >
      <FlaskConical className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}

export function StatusBadge({
  status,
  label,
  className,
}: {
  status: Extract<SemanticStatus, "safe" | "watch" | "danger">;
  label?: string;
  className?: string;
}) {
  return <StatusPill status={status} label={label} className={className} />;
}
