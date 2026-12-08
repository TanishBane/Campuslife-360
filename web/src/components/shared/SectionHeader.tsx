import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export interface SectionHeaderProps {
  eyebrow?: string;
  accentColor?: string;
  title: string;
  description?: string;
  badge?: ReactNode;
  action?: ReactNode;
  as?: "h1" | "h2" | "h3";
  className?: string;
}

/**
 * Clean editorial section header with optional eyebrow, badge, description, and action slot.
 */
export function SectionHeader({
  eyebrow,
  accentColor,
  title,
  description,
  badge,
  action,
  as: Heading = "h2",
  className,
}: SectionHeaderProps) {
  return (
    <div
      className={cn(
        "flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between",
        className
      )}
    >
      <div className="min-w-0 space-y-1">
        {(eyebrow || badge) && (
          <div className="flex flex-wrap items-center gap-2">
            {eyebrow && (
              <span
                className="inline-flex items-center gap-1.5 text-[11px] font-semibold"
                style={{ color: accentColor ?? "var(--text-tertiary)" }}
              >
                {accentColor && (
                  <span
                    aria-hidden="true"
                    className="inline-block h-2 w-2 shrink-0"
                    style={{ backgroundColor: accentColor }}
                  />
                )}
                {eyebrow}
              </span>
            )}
            {badge}
          </div>
        )}
        <Heading
          className={cn(
            "font-display font-semibold tracking-tight text-[var(--text-primary)]",
            Heading === "h1"
              ? "text-2xl leading-tight sm:text-3xl"
              : Heading === "h2"
                ? "text-lg leading-snug sm:text-xl"
                : "text-base leading-snug"
          )}
        >
          {title}
        </Heading>
        {description && (
          <p className="max-w-2xl text-sm leading-relaxed text-[var(--text-secondary)]">
            {description}
          </p>
        )}
      </div>
      {action && <div className="flex shrink-0 flex-wrap items-center gap-2">{action}</div>}
    </div>
  );
}
