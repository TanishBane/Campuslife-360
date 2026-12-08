import {
  AlertTriangle,
  CheckCircle2,
  Info,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import { cn } from "@/lib/utils";

export type SemanticStatus =
  | "safe"
  | "watch"
  | "danger"
  | "info"
  | "career"
  | "neutral";

const STATUS_STYLES: Record<
  SemanticStatus,
  {
    wrapper: string;
    icon: typeof CheckCircle2;
    defaultLabel: string;
  }
> = {
  safe: {
    wrapper:
      "border-emerald-600/20 bg-emerald-500/10 text-emerald-800 dark:border-[#34d399]/25 dark:bg-[#34d399]/10 dark:text-[#34d399]",
    icon: CheckCircle2,
    defaultLabel: "Safe",
  },
  watch: {
    wrapper:
      "border-amber-600/25 bg-amber-500/10 text-amber-800 dark:border-[#fbbf24]/25 dark:bg-[#fbbf24]/10 dark:text-[#fbbf24]",
    icon: AlertTriangle,
    defaultLabel: "Watch",
  },
  danger: {
    wrapper:
      "border-rose-600/25 bg-rose-500/10 text-rose-800 dark:border-[#fb7185]/25 dark:bg-[#fb7185]/10 dark:text-[#fb7185]",
    icon: ShieldAlert,
    defaultLabel: "Danger",
  },
  info: {
    wrapper:
      "border-blue-600/20 bg-blue-500/10 text-blue-800 dark:border-[#60a5fa]/25 dark:bg-[#60a5fa]/10 dark:text-[#60a5fa]",
    icon: Info,
    defaultLabel: "Info",
  },
  career: {
    wrapper:
      "border-violet-600/20 bg-violet-500/10 text-violet-800 dark:border-[#a78bfa]/25 dark:bg-[#a78bfa]/10 dark:text-[#a78bfa]",
    icon: Sparkles,
    defaultLabel: "Career",
  },
  neutral: {
    wrapper:
      "border-[var(--border-subtle)] bg-[var(--bg-muted)] text-[var(--text-secondary)]",
    icon: Info,
    defaultLabel: "Note",
  },
};

export interface StatusPillProps {
  status: SemanticStatus;
  label?: string;
  size?: "sm" | "md";
  className?: string;
}

/**
 * Accessible semantic status badge pairing color, icon, and text label.
 */
export function StatusPill({
  status,
  label,
  size = "sm",
  className,
}: StatusPillProps) {
  const config = STATUS_STYLES[status];
  const Icon = config.icon;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-md border font-medium leading-none whitespace-nowrap",
        size === "sm" ? "px-2 py-1 text-xs" : "px-2.5 py-1.5 text-xs",
        config.wrapper,
        className
      )}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
      <span>{label ?? config.defaultLabel}</span>
    </span>
  );
}
