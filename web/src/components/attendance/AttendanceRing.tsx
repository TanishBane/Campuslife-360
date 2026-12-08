"use client";

import { motion, useReducedMotion } from "framer-motion";
import { AlertTriangle, CheckCircle2, MinusCircle, ShieldAlert } from "lucide-react";
import type { AttendanceStatusBand } from "@/lib/domain/attendance-math";
import { cn } from "@/lib/utils";

const STATUS_META: Record<
  AttendanceStatusBand,
  {
    stroke: string;
    label: string;
    textClass: string;
    pillClass: string;
    Icon: typeof CheckCircle2;
  }
> = {
  safe: {
    stroke: "#34d399",
    label: "Safe",
    textClass: "text-emerald-700 dark:text-[#34d399]",
    pillClass:
      "border-emerald-600/20 bg-emerald-500/10 text-emerald-800 dark:border-[#34d399]/25 dark:bg-[#34d399]/10 dark:text-[#34d399]",
    Icon: CheckCircle2,
  },
  watch: {
    stroke: "#fbbf24",
    label: "Watch",
    textClass: "text-amber-700 dark:text-[#fbbf24]",
    pillClass:
      "border-amber-600/25 bg-amber-500/10 text-amber-800 dark:border-[#fbbf24]/25 dark:bg-[#fbbf24]/10 dark:text-[#fbbf24]",
    Icon: AlertTriangle,
  },
  danger: {
    stroke: "#fb7185",
    label: "Danger",
    textClass: "text-rose-700 dark:text-[#fb7185]",
    pillClass:
      "border-rose-600/25 bg-rose-500/10 text-rose-800 dark:border-[#fb7185]/25 dark:bg-[#fb7185]/10 dark:text-[#fb7185]",
    Icon: ShieldAlert,
  },
  no_data: {
    stroke: "#64748b",
    label: "No data",
    textClass: "text-[var(--text-secondary)]",
    pillClass: "border-[var(--border-subtle)] bg-[var(--bg-muted)] text-[var(--text-secondary)]",
    Icon: MinusCircle,
  },
};

export function AttendanceRing({
  percentage,
  status,
  size = 80,
  strokeWidth = 6,
  threshold,
  showBadge = false,
  decimals = 0,
  className,
}: {
  percentage: number | null;
  status: AttendanceStatusBand;
  size?: number;
  strokeWidth?: number;
  threshold?: number;
  showBadge?: boolean;
  decimals?: number;
  className?: string;
}) {
  const prefersReducedMotion = useReducedMotion();
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = percentage === null ? 0 : Math.max(0, Math.min(100, percentage));
  const strokeDashoffset = circumference - (clamped / 100) * circumference;

  const meta = STATUS_META[status];
  const StatusIcon = meta.Icon;

  const formattedPct =
    percentage === null ? "—" : `${percentage.toFixed(decimals)}%`;

  const thresholdTick = (() => {
    if (threshold === undefined || threshold <= 0 || threshold >= 100) return null;
    const angleRad = ((threshold / 100) * 360 - 90) * (Math.PI / 180);
    const innerR = radius - strokeWidth * 0.65;
    const outerR = radius + strokeWidth * 0.65;
    const cx = size / 2;
    const cy = size / 2;
    return {
      x1: cx + innerR * Math.cos(angleRad),
      y1: cy + innerR * Math.sin(angleRad),
      x2: cx + outerR * Math.cos(angleRad),
      y2: cy + outerR * Math.sin(angleRad),
    };
  })();

  const ariaLabel =
    percentage === null
      ? `Attendance: ${meta.label}`
      : `Attendance: ${percentage.toFixed(1)}%, ${meta.label}`;

  return (
    <div className={cn("inline-flex shrink-0 flex-col items-center gap-1.5", className)}>
      <div
        role="img"
        aria-label={ariaLabel}
        className="relative inline-flex shrink-0 items-center justify-center"
        style={{ width: size, height: size }}
      >
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
          <g transform={`rotate(-90 ${size / 2} ${size / 2})`}>
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              stroke="var(--border-subtle)"
              strokeWidth={strokeWidth}
            />
            {percentage !== null && (
              <motion.circle
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="none"
                stroke={meta.stroke}
                strokeWidth={strokeWidth}
                strokeLinecap="round"
                strokeDasharray={circumference}
                initial={
                  prefersReducedMotion
                    ? { strokeDashoffset }
                    : { strokeDashoffset: circumference }
                }
                animate={{ strokeDashoffset }}
                transition={
                  prefersReducedMotion
                    ? { duration: 0 }
                    : { duration: 0.55, ease: [0.22, 1, 0.36, 1] }
                }
              />
            )}
          </g>
          {thresholdTick && (
            <line
              x1={thresholdTick.x1}
              y1={thresholdTick.y1}
              x2={thresholdTick.x2}
              y2={thresholdTick.y2}
              stroke="var(--text-primary)"
              strokeOpacity={0.45}
              strokeWidth={1.5}
              strokeLinecap="round"
            />
          )}
        </svg>

        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span
            className={cn(
              "font-display font-semibold leading-none tracking-tight tabular-nums",
              size >= 88 ? "text-base" : "text-sm"
            )}
          >
            {formattedPct}
          </span>
          {!showBadge && (
            <span
              className={cn(
                "mt-0.5 inline-flex items-center gap-0.5 text-[10px] font-medium leading-none",
                meta.textClass
              )}
            >
              <StatusIcon className="h-2.5 w-2.5" aria-hidden="true" />
              <span>{meta.label}</span>
            </span>
          )}
        </div>
      </div>

      {showBadge && (
        <span
          className={cn(
            "inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-medium",
            meta.pillClass
          )}
        >
          <StatusIcon className="h-3 w-3" aria-hidden="true" />
          <span>{meta.label}</span>
        </span>
      )}
    </div>
  );
}
