import { AlertTriangle, CheckCircle2, Info, ShieldAlert } from "lucide-react";
import { cn } from "@/lib/utils";

export function DemoDataBadge({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-muted)] px-2 py-0.5 text-[11px] font-medium text-[var(--text-secondary)]",
        className
      )}
    >
      <Info className="h-3 w-3" aria-hidden="true" />
      Demo data
    </span>
  );
}

export function PrototypeBadge({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 text-xs font-medium text-amber-600 dark:text-amber-300",
        className
      )}
    >
      <Info className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      Prototype - features are proposed, not production-validated
    </span>
  );
}

export function StatusBadge({
  status,
  label,
}: {
  status: "safe" | "watch" | "danger";
  label?: string;
}) {
  if (status === "safe") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 dark:text-[#34d399]">
        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
        {label ?? "Safe"}
      </span>
    );
  }
  if (status === "watch") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-0.5 text-xs font-semibold text-amber-700 dark:text-[#fbbf24]">
        <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
        {label ?? "Watch"}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/15 px-2.5 py-0.5 text-xs font-semibold text-rose-700 dark:text-[#fb7185]">
      <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
      {label ?? "Danger"}
    </span>
  );
}
