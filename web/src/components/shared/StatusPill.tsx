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
      "border-[var(--border-strong)] bg-[var(--accent-bg)] text-[var(--accent-fg)]",
    icon: CheckCircle2,
    defaultLabel: "Safe",
  },
  watch: {
    wrapper:
      "border-[var(--border-strong)] bg-[var(--bg-elevated)] text-[var(--text-primary)]",
    icon: AlertTriangle,
    defaultLabel: "Watch",
  },
  danger: {
    wrapper:
      "border-[var(--text-primary)] bg-[var(--bg-base)] text-[var(--text-primary)]",
    icon: ShieldAlert,
    defaultLabel: "Danger",
  },
  info: {
    wrapper:
      "border-[var(--border-subtle)] bg-[var(--bg-muted)] text-[var(--text-primary)]",
    icon: Info,
    defaultLabel: "Info",
  },
  career: {
    wrapper:
      "border-[var(--border-strong)] bg-[var(--bg-elevated)] text-[var(--text-primary)]",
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
 * Monochrome 2D pixel-game status badge pairing border weight, icon, and text label.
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
        "inline-flex items-center gap-1.5 rounded-[2px] border-2 font-display font-bold leading-none whitespace-nowrap uppercase tracking-wider",
        size === "sm" ? "px-2 py-1 text-[10px]" : "px-2.5 py-1.5 text-[11px]",
        config.wrapper,
        className
      )}
    >
      <Icon className="h-3 w-3 shrink-0" strokeWidth={2} aria-hidden="true" />
      <span>{label ?? config.defaultLabel}</span>
    </span>
  );
}
