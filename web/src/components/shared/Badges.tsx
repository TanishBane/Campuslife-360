import { AlertTriangle, CheckCircle2, Info, ShieldAlert } from "lucide-react";
import { cn } from "@/lib/utils";

export function DemoDataBadge({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-2 text-xs text-[var(--text-secondary)]",
        className
      )}
    >
      <Info className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
      Demo data
    </span>
  );
}

export function PrototypeBadge({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-2 text-xs text-amber-700 dark:text-amber-300",
        className
      )}
    >
      <Info className="h-4 w-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
      Prototype · Features are not production-validated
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
      <span className="inline-flex items-center gap-2 text-xs font-medium text-emerald-700 dark:text-[#4cc38a]">
        <CheckCircle2 className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
        {label ?? "Safe"}
      </span>
    );
  }
  if (status === "watch") {
    return (
      <span className="inline-flex items-center gap-2 text-xs font-medium text-amber-700 dark:text-[#fbbf24]">
        <AlertTriangle className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
        {label ?? "Watch"}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-2 text-xs font-medium text-rose-700 dark:text-[#e5484d]">
      <ShieldAlert className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
      {label ?? "Danger"}
    </span>
  );
}
