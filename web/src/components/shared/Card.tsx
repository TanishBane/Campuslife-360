import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  variant?: "default" | "elevated" | "muted";
  interactive?: boolean;
}

/**
 * Crisp 1px-bordered surface container inspired by Linear & Stripe.
 */
export function Card({
  className,
  variant = "default",
  interactive = false,
  ...props
}: CardProps) {
  return (
    <div
      className={cn(
        "rounded-xl border border-[var(--border-subtle)] transition-colors duration-150",
        variant === "default" && "bg-[var(--bg-card)] shadow-[var(--shadow-subtle)]",
        variant === "elevated" && "bg-[var(--bg-elevated)] shadow-[var(--shadow-subtle)]",
        variant === "muted" && "bg-[var(--bg-muted)]",
        interactive &&
          "hover:border-[var(--border-strong)] hover:bg-[var(--bg-elevated)]",
        className
      )}
      {...props}
    />
  );
}

export function CardHeader({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("flex items-start justify-between gap-3 p-5 pb-0", className)} {...props} />;
}

export function CardTitle({ className, ...props }: HTMLAttributes<HTMLHeadingElement>) {
  return (
    <h3
      className={cn(
        "font-display text-base font-semibold tracking-tight text-[var(--text-primary)]",
        className
      )}
      {...props}
    />
  );
}

export function CardDescription({ className, ...props }: HTMLAttributes<HTMLParagraphElement>) {
  return (
    <p
      className={cn("mt-0.5 text-xs leading-relaxed text-[var(--text-secondary)]", className)}
      {...props}
    />
  );
}

export function CardContent({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("p-5", className)} {...props} />;
}

export function CardFooter({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "flex items-center justify-between gap-3 border-t border-[var(--border-subtle)] px-5 py-3.5",
        className
      )}
      {...props}
    />
  );
}
